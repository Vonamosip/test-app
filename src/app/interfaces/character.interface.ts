export interface ICharacter {
  id: number;
  age: number;
  birthdate: string;
  gender: string;
  name: string;
  occupation: string;
  portrait_path: string;
  phrases: string[];
  status: string;
}

export interface ISearchHistory {
  id: string;
  query: string;
  timestamp: number;
}
