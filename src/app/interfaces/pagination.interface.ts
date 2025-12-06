export interface IApiPageInfo {
  count: number;
  pages: number;
  next: string | null;
  prev: string | null;
}

export interface IApiResponse<T> {
  info: IApiPageInfo;
  results: T[];
}
