import { Component, computed, inject, OnInit, signal, Output, EventEmitter, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { debounceTime, distinctUntilChanged, switchMap, finalize, tap } from 'rxjs/operators';
import { of } from 'rxjs';
import { SimpsonsService } from '../../services/simpsons.service';
import { ICharacter } from '../../interfaces/character.interface';
import { IPaginatedResponse } from '../../interfaces/pagination.interface';
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { MatIconModule } from '@angular/material/icon';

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
export class SearchBarComponent implements OnInit {
  @Output() searchChange = new EventEmitter<string>();

  private destroyRef = inject(DestroyRef);
  private simpsonsService = inject(SimpsonsService);

  public searchControl = new FormControl('');
  public characters = signal<ICharacter[]>([]);
  public isLoading = signal(false);

  public searchedCharacters = computed(() => {
    const chars = this.characters();
    if (!chars) return [];
    return chars.map(c => c.name);
  });

  ngOnInit() {
    this.searchControl.valueChanges.pipe(
      debounceTime(500),
      distinctUntilChanged(),
      tap((searchTerm) => {
        this.searchChange.emit(searchTerm ?? '');
      }),
      switchMap((searchTerm) => {
        const numericId = parseInt(searchTerm || '', 10);

        if (!searchTerm || isNaN(numericId)) {
          this.characters.set([]);
          return of(null);
        }

        this.isLoading.set(true);

        return this.simpsonsService.getCharacters(null, numericId).pipe(
          finalize(() => this.isLoading.set(false))
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe((response: IPaginatedResponse | ICharacter | null) => {
      if (!response) {
        this.characters.set([]);
        return;
      }

      if ('results' in response) {
         this.characters.set(response.results);
      } else {
         this.characters.set([response as ICharacter]);
      }
    });
  }
}
