import { createFeatureSelector, createSelector } from '@ngrx/store';
import { CharacterState, selectAll } from './characters.reducers';

export const selectCharacterState = createFeatureSelector<CharacterState>('character');

export const selectAllCharacters = createSelector(
  selectCharacterState,
  selectAll
);

export const selectIsLoading = createSelector(
  selectCharacterState,
  (state) => state.isLoading
);

export const selectSelectedCharacter = createSelector(
  selectCharacterState,
  (state) => state.selectedCharacter
);

export const selectSearchId = createSelector(
  selectCharacterState,
  (state) => state.searchId
);

export const selectPagination = createSelector(
  selectCharacterState,
  (state) => state.pagination
);

export const selectCurrentPage = createSelector(
  selectCharacterState,
  (state) => state.currentPage
);

export const selectAutocompleteOptions = createSelector(
  selectCharacterState,
  (state) => state.autocompleteOptions
);
