import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, switchMap, map, throwError } from 'rxjs';
import { WeatherPointResponse, WeatherForecastResponse, ForecastPeriod, GeocodingResponse} from '../models/weather.model';

@Injectable({
  providedIn: 'root'
})

export class WeatherService {
  protected readonly http = inject(HttpClient);
  protected readonly apiUrl = 'https://api.weather.gov';
  protected readonly geoUrl = 'https://geocoding-api.open-meteo.com/v1/search';
  protected readonly headers = new HttpHeaders({
    'Accept': 'application/geo+json'
  });

  // Search for a city and retrieve its coordinates
   public getForecastByCity(cityName: string, hourly: boolean = false): Observable<{ city: string; state: string; periods: ForecastPeriod[]; }> {
    const geoRequest = `${this.geoUrl}?name=${encodeURIComponent(cityName)}&count=1&language=en`;
    return this.http.get<GeocodingResponse>(geoRequest).pipe(
      switchMap(response => {
        // Check whether the city was found
        if (!response.results || response.results.length === 0) {
          return throwError(() =>
            new Error('City not found. Please try another city.')
          );
        }
        const location = response.results[0];
        const latitude = location.latitude;
        const longitude = location.longitude;
        // Retrieve the NWS forecast
        return this.getForecast(latitude, longitude, hourly).pipe(
          map(forecast => ({
            ...forecast,
            city: location.name,
            state: location.admin1 || location.country
          }))
        );
      })
    );
  }

  // Retrieve the forecast using coordinates
  protected getForecast(latitude: number, longitude: number, hourly: boolean = false): Observable<{city: string; state: string; periods: ForecastPeriod[];}> {
    const pointUrl = `${this.apiUrl}/points/${latitude},${longitude}`;
    return this.http.get<WeatherPointResponse>(pointUrl, { headers: this.headers }).pipe(
      switchMap(response => {
        const properties = response.properties;
        const forecastUrl = hourly ? properties.forecastHourly : properties.forecast;
        return this.http.get<WeatherForecastResponse>(forecastUrl, { headers: this.headers }).pipe(
          map(forecast => ({
            city: properties.relativeLocation.properties.city,
            state: properties.relativeLocation.properties.state,
            periods: forecast.properties.periods
          }))
        );
      })
    );
  }
}