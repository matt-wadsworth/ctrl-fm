//! A small parser for Valve's text KeyValues format (`.vdf`, `.acf`).
//!
//! Steam writes its library list, app manifests and launch options in this
//! format. A real parser is used here, not a regular expression, because
//! paths contain escaped backslashes and values may contain braces.

#[derive(Clone, Debug, PartialEq)]
pub enum Vdf {
    Str(String),
    Obj(Vec<(String, Vdf)>),
}

impl Vdf {
    /// Parses a document. The result is an object holding the top-level keys.
    pub fn parse(text: &str) -> Option<Vdf> {
        let mut tokens = Tokens::new(text);
        let mut root = Vec::new();
        while let Some(token) = tokens.next() {
            match token {
                Token::Text(key) => root.push((key, parse_value(&mut tokens, 0)?)),
                Token::Open | Token::Close => return None,
            }
        }
        Some(Vdf::Obj(root))
    }

    /// Child by key. Keys are compared without regard to case, as Steam does.
    pub fn get(&self, key: &str) -> Option<&Vdf> {
        match self {
            Vdf::Obj(entries) => entries
                .iter()
                .find(|(name, _)| name.eq_ignore_ascii_case(key))
                .map(|(_, value)| value),
            Vdf::Str(_) => None,
        }
    }

    pub fn path(&self, keys: &[&str]) -> Option<&Vdf> {
        keys.iter().try_fold(self, |node, key| node.get(key))
    }

    pub fn as_str(&self) -> Option<&str> {
        match self {
            Vdf::Str(value) => Some(value),
            Vdf::Obj(_) => None,
        }
    }

    pub fn entries(&self) -> &[(String, Vdf)] {
        match self {
            Vdf::Obj(entries) => entries,
            Vdf::Str(_) => &[],
        }
    }
}

const MAX_DEPTH: usize = 64;

fn parse_value(tokens: &mut Tokens<'_>, depth: usize) -> Option<Vdf> {
    match tokens.next()? {
        Token::Text(value) => Some(Vdf::Str(value)),
        Token::Open => {
            if depth >= MAX_DEPTH {
                return None;
            }
            let mut entries = Vec::new();
            loop {
                match tokens.next()? {
                    Token::Close => return Some(Vdf::Obj(entries)),
                    Token::Text(key) => entries.push((key, parse_value(tokens, depth + 1)?)),
                    Token::Open => return None,
                }
            }
        }
        Token::Close => None,
    }
}

enum Token {
    Text(String),
    Open,
    Close,
}

struct Tokens<'a> {
    chars: std::iter::Peekable<std::str::Chars<'a>>,
}

impl<'a> Tokens<'a> {
    fn new(text: &'a str) -> Self {
        Self {
            chars: text.chars().peekable(),
        }
    }

    fn next(&mut self) -> Option<Token> {
        loop {
            let c = *self.chars.peek()?;
            if c.is_whitespace() || c == '\u{feff}' {
                self.chars.next();
            } else if c == '/' {
                // Line comment.
                self.chars.next();
                if self.chars.peek() == Some(&'/') {
                    for skipped in self.chars.by_ref() {
                        if skipped == '\n' {
                            break;
                        }
                    }
                } else {
                    return Some(Token::Text(self.bare('/')));
                }
            } else {
                break;
            }
        }
        match self.chars.next()? {
            '{' => Some(Token::Open),
            '}' => Some(Token::Close),
            '"' => {
                let mut value = String::new();
                loop {
                    match self.chars.next()? {
                        '"' => break,
                        '\\' => match self.chars.next()? {
                            'n' => value.push('\n'),
                            't' => value.push('\t'),
                            other => value.push(other),
                        },
                        other => value.push(other),
                    }
                }
                Some(Token::Text(value))
            }
            first => Some(Token::Text(self.bare(first))),
        }
    }

    fn bare(&mut self, first: char) -> String {
        let mut value = String::from(first);
        while let Some(&c) = self.chars.peek() {
            if c.is_whitespace() || c == '{' || c == '}' || c == '"' {
                break;
            }
            value.push(c);
            self.chars.next();
        }
        value
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const LIBRARIES: &str = r#"
"libraryfolders"
{
	// a comment
	"0"
	{
		"path"		"C:\\Program Files (x86)\\Steam"
		"apps"
		{
			"228980"		"157818239"
		}
	}
	"1"
	{
		"path"		"D:\\Games\\Steam"
		"label"		"with \"quotes\" and {braces}"
	}
}
"#;

    #[test]
    fn parses_library_folders() {
        let doc = Vdf::parse(LIBRARIES).unwrap();
        let folders = doc.get("LibraryFolders").unwrap();
        let paths: Vec<_> = folders
            .entries()
            .iter()
            .filter_map(|(_, entry)| entry.get("path")?.as_str())
            .collect();
        assert_eq!(paths, [r"C:\Program Files (x86)\Steam", r"D:\Games\Steam"]);
        assert_eq!(
            doc.path(&["libraryfolders", "1", "label"]).unwrap().as_str(),
            Some(r#"with "quotes" and {braces}"#)
        );
    }

    #[test]
    fn parses_bare_tokens() {
        let doc = Vdf::parse("AppState { appid 4530370 installdir \"Football Manager 27\" }").unwrap();
        assert_eq!(doc.path(&["AppState", "appid"]).unwrap().as_str(), Some("4530370"));
    }

    #[test]
    fn rejects_unbalanced_input() {
        assert!(Vdf::parse("\"a\" {").is_none());
        assert!(Vdf::parse("}").is_none());
    }
}
