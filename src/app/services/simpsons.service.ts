import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';
import { IPaginatedResponse } from '../interfaces/pagination.interface';
import { ICharacter } from '../interfaces/character.interface';

@Injectable({
  providedIn: 'root'
})
export class SimpsonsService {
  private httpClient = inject(HttpClient);

  public getCharacters(
    page: number | null,
    id: number | null
  ): Observable<IPaginatedResponse | ICharacter> {

    let url = `${environment.Api}/characters`;
    let params = new HttpParams();

    if (id !== null) {
      url = `${url}/${id}`;
    }
    else if (page !== null) {
      params = params.set('page', page.toString());
    }

    return this.httpClient.get<IPaginatedResponse | ICharacter>(url, { params });
  }
}
