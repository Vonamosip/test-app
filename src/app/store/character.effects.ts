import { inject, Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { of } from 'rxjs';
import { map, catchError, switchMap, withLatestFrom } from 'rxjs/operators';
import * as CharacterActions from './characters.actions';
import * as CharacterSelectors from './character.selector';
import { SimpsonsService } from '../services/simpsons.service';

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
      switchMap(([action, page, searchId]) => {
        const isSearchAction = action.type === CharacterActions.setSearchId.type;
        const apiPage = searchId !== null ? null : (isSearchAction ? 1 : page);
        const apiId = searchId;

        return this.simpsonsService.getCharacters(apiPage, apiId).pipe(
          map(response => CharacterActions.loadCharactersSuccess({ response })),
          catchError(error => of(CharacterActions.loadCharactersFailure({ error })))
        );
      })
    )
  );
}
