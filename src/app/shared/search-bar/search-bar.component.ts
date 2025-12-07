import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { Store } from '@ngrx/store';
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import * as CharacterActions from '../../store/characters.actions';
import * as CharacterSelectors from '../../store/character.selector';
import { ICharacter } from '../../interfaces/character.interface';

@Component({
  selector: 'app-search-bar',
  standalone: true,
  imports: [
    MatIconModule,
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatAutocompleteModule
  ],
  templateUrl: './search-bar.component.html',
  styleUrls: ['./search-bar.component.scss']
})
export class SearchBarComponent {
  private store = inject(Store);

  public searchControl = new FormControl<string | ICharacter>('');
  public characters = this.store.selectSignal(CharacterSelectors.selectAllCharacters);

  constructor() {
    this.searchControl.valueChanges.pipe(
      debounceTime(500),
      distinctUntilChanged(),
      takeUntilDestroyed()
    ).subscribe((searchTerm) => {
      const term = typeof searchTerm === 'string' ? searchTerm : searchTerm?.id.toString();
      this.store.dispatch(CharacterActions.setSearchId({ id: term ?? '' }));
    });
  }

  public displayFn(character: ICharacter): string {
    return character && character.name ? character.name : '';
  }

  public clearSearch(): void {
    this.searchControl.setValue('');
  }
}
