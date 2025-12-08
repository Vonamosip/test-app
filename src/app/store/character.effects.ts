import { inject, Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { of } from 'rxjs';
import { map, catchError, switchMap, withLatestFrom, tap } from 'rxjs/operators';
import { concatLatestFrom } from '@ngrx/operators';
import * as CharacterActions from './characters.actions';
import * as CharacterSelectors from './character.selector';
import { SimpsonsService } from '../services/simpsons.service';
import { ISearchHistory } from '../interfaces/character.interface';

@Injectable()
export class CharacterEffects {
  private actions$ = inject(Actions);
  private store = inject(Store);
  private simpsonsService = inject(SimpsonsService);

  loadCharacters$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CharacterActions.setSearch, CharacterActions.loadNextPage),
      withLatestFrom(
        this.store.select(CharacterSelectors.selectCurrentPage),
        this.store.select(CharacterSelectors.selectSearchId),
        this.store.select(CharacterSelectors.selectSearchQuery)
      ),
      switchMap(([action, page, searchId, searchQuery]) => {
        const isSearchAction = action.type === CharacterActions.setSearch.type;
        const apiPage = searchId !== null ? null : (isSearchAction ? 1 : page);

        if (searchId !== null) {
           return this.simpsonsService.getCharacters(null, searchId).pipe(
             map(response => CharacterActions.loadCharactersSuccess({ response })),
             catchError(error => of(CharacterActions.loadCharactersFailure({ error })))
           );
        }

        if (searchQuery && searchQuery.trim() !== '') {
            return of(CharacterActions.loadCharactersSuccess({
                response: { results: [], count: 0, pages: 0, next: null, prev: null }
            }));
        }

        return this.simpsonsService.getCharacters(apiPage, null).pipe(
          map(response => CharacterActions.loadCharactersSuccess({ response })),
          catchError(error => of(CharacterActions.loadCharactersFailure({ error })))
        );
      })
    )
  );

  addToHistoryOnSuccess$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CharacterActions.loadCharactersSuccess),
      concatLatestFrom(() => this.store.select(CharacterSelectors.selectSearchQuery)),
      tap(([action, query]) => {
        let hasResults = false;

        if (action.response && 'results' in action.response) {
            hasResults = Array.isArray(action.response.results) && action.response.results.length > 0;
        } else {
            hasResults = !!action.response && 'id' in (action.response as any);
        }

        if (hasResults && query && query.trim().length > 0) {
          const historyItem: ISearchHistory = {
            id: query.trim(),
            query: query.trim(),
            timestamp: Date.now()
          };
          this.store.dispatch(CharacterActions.addToHistory({ item: historyItem }));
        }
      })
    ),
    { dispatch: false }
  );
}
