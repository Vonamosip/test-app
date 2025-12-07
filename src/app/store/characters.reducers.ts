import { createReducer, on } from '@ngrx/store';
import { createEntityAdapter, EntityAdapter, EntityState } from '@ngrx/entity';
import { ICharacter } from '../interfaces/character.interface';
import { IApiPageInfo } from '../interfaces/pagination.interface';
import * as CharacterActions from './characters.actions';


export interface CharacterState extends EntityState<ICharacter> {
  isLoading: boolean;
  error: any;
  pagination: IApiPageInfo | null;
  selectedCharacter: ICharacter | null;
  searchId: number | null;
  currentPage: number;
  autocompleteOptions: ICharacter[];
}

export const appAdapter: EntityAdapter<ICharacter> = createEntityAdapter<ICharacter>({
  selectId: (character) => character.id,
  sortComparer: false
});

export const initialState: CharacterState = appAdapter.getInitialState({
  isLoading: false,
  error: null,
  pagination: null,
  selectedCharacter: null,
  searchId: null,
  currentPage: 1,
  autocompleteOptions: []
});

export const characterReducer = createReducer(
  initialState,

  on(CharacterActions.setSearchId, (state, { id }) => {
    const numericId = parseInt(id, 10);
    const isValidId = !isNaN(numericId) && id.trim() !== '';

    return appAdapter.removeAll({
      ...state,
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

  on(CharacterActions.loadAutocompleteSuccess, (state, { response }) => {
    let options: ICharacter[] = [];
    if ('results' in response) {
      options = response.results;
    } else {
      options = [response as ICharacter];
    }
    return { ...state, autocompleteOptions: options };
  }),

  on(CharacterActions.selectCharacter, (state, { character }) => ({
    ...state,
    selectedCharacter: character
  })),

  on(CharacterActions.clearSelection, (state) => ({
    ...state,
    selectedCharacter: null
  }))
);

export const {
  selectAll,
} = appAdapter.getSelectors();
