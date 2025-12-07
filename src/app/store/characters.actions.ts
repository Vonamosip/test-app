import { createAction, props } from '@ngrx/store';
import { HttpErrorResponse } from '@angular/common/http';
import { ICharacter } from '../interfaces/character.interface';
import { IPaginatedResponse } from '../interfaces/pagination.interface';

export const setSearchId = createAction(
  '[SearchBar] Set Search ID',
  props<{ id: string }>()
);

export const loadNextPage = createAction(
  '[VirtualScroll] Load Next Page'
);

export const loadCharactersSuccess = createAction(
  '[Character API] Load Characters Success',
  props<{ response: IPaginatedResponse | ICharacter }>()
);

export const loadCharactersFailure = createAction(
  '[Character API] Load Characters Failure',
  props<{ error: HttpErrorResponse }>()
);

export const loadAutocompleteOptions = createAction(
  '[SearchBar] Load Autocomplete Options',
  props<{ id: string }>()
);

export const loadAutocompleteSuccess = createAction(
  '[SearchBar] Load Autocomplete Success',
  props<{ response: IPaginatedResponse | ICharacter }>()
);

export const selectCharacter = createAction(
  '[Character List] Select Character',
  props<{ character: ICharacter }>()
);

export const clearSelection = createAction(
  '[Modal] Clear Selection'
);
