import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { JsonPipe, DatePipe } from '@angular/common';
import { ForecastPeriod } from './models/weather.model';
import { WeatherService } from './services/weather.service';

@Component({
  imports: [FormsModule, JsonPipe, DatePipe],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('my-weather-app');
  protected readonly weatherService = inject(WeatherService);
  protected forecastType = signal('d');
  protected error = signal('');
  protected isLoading = signal(false);
  protected cityName = '';
  protected city = signal('');
  protected state = signal('');
  protected periods = signal<ForecastPeriod[]>([]);

  public getWeather(): void {
    this.cityName = this.cityName.trim();
    if (!this.cityName) {
          this.error.set('Please enter a city name.');
          return;
        }
        this.isLoading.set(true);
        this.error.set('');
        this.periods.set([]);
        this.weatherService.getForecastByCity(this.cityName, this.forecastType() === 'h', this.forecastType() === 'd')
          .subscribe({
            next: (response) => {
              this.city.set(response.city);
              this.state.set(response.state);
              this.periods.set(response.periods);
              this.isLoading.set(false);
            },
            error: (err) => {
              console.error('Weather API error:', err);
              this.error.set(
                err instanceof Error
                  ? err.message
                  : 'Unable to retrieve weather information.'
              );
              this.isLoading.set(false);
            }
          }
        )
  }

  public toggleForecast(type: string): void {
    if(type !== 'h' && type !== 'd' && type !== 'w') {
        console.error(`Unexpected forecast type: ${type}`);
        this.error.set('Unexpected forecast type.');
        this.isLoading.set(false);
    }
    else {
      this.forecastType.set(type);
      this.getWeather();
    }
  }
}
