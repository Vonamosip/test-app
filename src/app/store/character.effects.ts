import { inject, Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { of } from 'rxjs';
import { map, catchError, switchMap, withLatestFrom, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { SimpsonsService } from '../services/simpsons.service';
import * as CharacterActions from './characters.actions';
import * as CharacterSelectors from './character.selector';


@Injectable()
export class CharacterEffects {
  private actions$ = inject(Actions);
  private store = inject(Store);
  private simpsonsService = inject(SimpsonsService);

  loadCharacters$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CharacterActions.setSearchId, CharacterActions.loadNextPage),
      withLatestFrom(
        this.store.select(CharacterSelectors.selectCurrentPage),
        this.store.select(CharacterSelectors.selectSearchId)
      ),
      switchMap(([_, page, searchId]) => {
        const apiPage = searchId !== null ? null : page;

        return this.simpsonsService.getCharacters(apiPage, searchId).pipe(
          map(response => CharacterActions.loadCharactersSuccess({ response })),
          catchError(error => of(CharacterActions.loadCharactersFailure({ error })))
        );
      })
    )
  );

  loadAutocomplete$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CharacterActions.loadAutocompleteOptions),
      debounceTime(500),
      distinctUntilChanged((prev, curr) => prev.id === curr.id),
      switchMap(({ id }) => {
        const numericId = parseInt(id, 10);

        if (!id || isNaN(numericId)) {
          return of(CharacterActions.loadAutocompleteSuccess({ response: { results: [], count: 0, pages: 0, next: null, prev: null } }));
        }

        return this.simpsonsService.getCharacters(null, numericId).pipe(
          map(response => CharacterActions.loadAutocompleteSuccess({ response })),
          catchError(error => of(CharacterActions.loadCharactersFailure({ error })))
        );
      })
    )
  );
}
