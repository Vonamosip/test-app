import { Component, OnInit, signal, WritableSignal, inject } from '@angular/core';
import { ICharacter } from '../../interfaces/character.interface';
import { IPaginatedResponse, IApiPageInfo } from '../../interfaces/pagination.interface';
import { SimpsonsService } from '../../services/simpsons.service';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { CharacterComponent } from "../../shared/character/character.component";
import { SearchBarComponent } from '../../shared/search-bar/search-bar.component';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ModalComponent } from '../../shared/modal/modal.component';

@Component({
  standalone: true,
  selector: 'app-main',
  templateUrl: './main.component.html',
  styleUrls: ['./main.component.scss'],
  imports: [
    CharacterComponent,
    SearchBarComponent,
    MatProgressSpinnerModule,
    ScrollingModule,
    ModalComponent
  ]
})
export class MainComponent implements OnInit {
  private simpsonsService = inject(SimpsonsService);

  public characters: WritableSignal<ICharacter[]> = signal([]);
  public isLoading: WritableSignal<boolean> = signal(false);
  public error: WritableSignal<boolean> = signal(false);
  public selectCharacter: WritableSignal<ICharacter | null> = signal(null);

  public currentPage: WritableSignal<number> = signal(1);
  public searchId: WritableSignal<number | null> = signal(null);
  public pagination: WritableSignal<IApiPageInfo | null> = signal(null);

  ngOnInit() {
    this.loadCharacters(1, null);
  }

  public onSearch(searchTerm: string) {
    const numericId = parseInt(searchTerm, 10);
    const isNumber = !isNaN(numericId) && searchTerm.trim() !== '';

    this.currentPage.set(1);
    this.pagination.set(null);
    this.characters.set([]);

    if (isNumber) {
      this.searchId.set(numericId);
      this.loadCharacters(null, numericId);
    } else {
      this.searchId.set(null);
      this.loadCharacters(1, null);
    }
  }

  public loadCharacters(page: number | null, id: number | null) {
    this.isLoading.set(true);
    this.error.set(false);

    this.simpsonsService.getCharacters(page, id)
      .subscribe({
        next: (response: IPaginatedResponse | ICharacter) => {
          let newChars: ICharacter[] = [];
          if ('results' in response) {
            newChars = response.results;
            this.pagination.set({
              count: response.count,
              pages: response.pages,
              next: response.next,
              prev: response.prev
            });
          } else {
            newChars = [response as ICharacter];
            this.pagination.set(null);
          }

          if (id !== null || page === 1) {
            this.characters.set(newChars);
          } else {
            this.characters.set([...this.characters(), ...newChars]);
          }

          this.isLoading.set(false);
        },
        error: () => {
          this.error.set(true);
          this.isLoading.set(false);
        }
      });
  }

  public selectCharacterHandler(character: ICharacter) {
    this.selectCharacter.set(character);
  }

  public closeModal() {
    this.selectCharacter.set(null);
  }

  public onScroll(index: number) {
    if (this.searchId() !== null) return;

    if (this.isLoading()) return;


    const totalPages = this.pagination()?.pages || 100;

    if (index + 5 >= this.characters().length && this.currentPage() < totalPages) {
      const nextPage = this.currentPage() + 1;
      this.currentPage.set(nextPage);
      this.loadCharacters(nextPage, null);
    }
  }

}
