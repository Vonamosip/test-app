import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { EMPTY } from 'rxjs/internal/observable/empty';
import { environment } from '../environments/environment.development';
import { IApiPageInfo, IApiResponse } from '../interfaces/pagination.interface';
import { ICharacter } from '../interfaces/character.interface';

@Injectable({
  providedIn: 'root'
})
export class SimpsonsService {

constructor() { }

  private httpClient = inject(HttpClient);

public getCharacters(
  page: number,
  character: string | null,
  pagination: IApiPageInfo | null
): Observable<IApiResponse<ICharacter>> {


  if (pagination && page > pagination.pages) {
    return EMPTY;
  }

  let params = new HttpParams()
    .set('page', page.toString());

  if (character) {
    params = params.set('name', character);
  }

  return this.httpClient.get<IApiResponse<ICharacter>>(
    `${environment.Api}/character`,
    { params }
  );
}

}
