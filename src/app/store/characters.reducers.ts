import { createReducer, on } from '@ngrx/store';
import { createEntityAdapter, EntityAdapter, EntityState } from '@ngrx/entity';
import * as CharacterActions from './characters.actions';
import { ICharacter } from '../interfaces/character.interface';
import { IPaginatedResponse, IApiPageInfo } from '../interfaces/pagination.interface';
import { ChangedCanvasCharacter } from '../interfaces/canvas.interface';
import { ISearchHistory } from '../interfaces/character.interface';

export interface HistoryState extends EntityState<ISearchHistory> {}

export interface CharacterState extends EntityState<ICharacter> {
  isLoading: boolean;
  error: any;
  pagination: IApiPageInfo | null;
  selectedCharacter: ICharacter | null;
  searchId: number | null;
  searchQuery: string;
  currentPage: number;
  changedCharacters: ChangedCanvasCharacter[];
  history: HistoryState;
}

export const appAdapter: EntityAdapter<ICharacter> = createEntityAdapter<ICharacter>({
  selectId: (character) => character.id,
  sortComparer: false
});

export const historyAdapter: EntityAdapter<ISearchHistory> = createEntityAdapter<ISearchHistory>({
  selectId: (item) => item.id,
  sortComparer: (a, b) => b.timestamp - a.timestamp
});

export const initialState: CharacterState = appAdapter.getInitialState({
  isLoading: false,
  error: null,
  pagination: null,
  selectedCharacter: null,
  searchQuery: '',
  searchId: null,
  currentPage: 1,
  changedCharacters: [],
  history: historyAdapter.getInitialState()
});

export const characterReducer = createReducer(
  initialState,

  on(CharacterActions.setSearch, (state, { query }) => {
    const numericId = parseInt(query, 10);
    const isValidId = !isNaN(numericId) && query.trim() !== '';

    return appAdapter.removeAll({
      ...state,
      searchQuery: query,
      searchId: isValidId ? numericId : null,
      currentPage: 1,
      pagination: null,
      isLoading: true,
      error: null
    });
  }),

  on(CharacterActions.loadNextPage, (state) => ({
    ...state,
    currentPage: state.currentPage + 1,
    isLoading: true
  })),

  on(CharacterActions.loadCharactersSuccess, (state, { response }) => {
    let newChars: ICharacter[] = [];
    let newInfo: IApiPageInfo | null = null;

    if ('results' in response) {
      newChars = response.results;
      newInfo = {
        count: response.count,
        pages: response.pages,
        next: response.next,
        prev: response.prev
      };
    } else {
      newChars = [response as ICharacter];
      newInfo = null;
    }

    return appAdapter.addMany(newChars, {
      ...state,
      isLoading: false,
      pagination: newInfo,
      error: null
    });
  }),

  on(CharacterActions.loadCharactersFailure, (state, { error }) => ({
    ...state,
    isLoading: false,
    error
  })),

  on(CharacterActions.selectCharacter, (state, { character }) => ({
    ...state,
    selectedCharacter: character
  })),

  on(CharacterActions.clearSelection, (state) => ({
    ...state,
    selectedCharacter: null
  })),

  on(CharacterActions.updateChangedCharacters, (state, { changedCharacters }) => ({
    ...state,
    changedCharacters
  })),

  on(CharacterActions.addToHistory, (state, { item }) => ({
    ...state,
    history: historyAdapter.upsertOne(item, state.history)
  })),

  on(CharacterActions.clearHistory, (state) => ({
    ...state,
    history: historyAdapter.removeAll(state.history)
  }))
);

export const { selectAll } = appAdapter.getSelectors();
export const { selectAll: selectAllHistoryItems } = historyAdapter.getSelectors();
