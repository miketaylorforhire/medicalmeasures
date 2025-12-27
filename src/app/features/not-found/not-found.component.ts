import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterModule, MatButtonModule, MatIconModule],
  template: `
    <div class="not-found-page">
      <div class="not-found-content">
        <div class="error-code">404</div>
        <mat-icon class="error-icon">search_off</mat-icon>
        <h1>Page Not Found</h1>
        <p>The page you're looking for doesn't exist or has been moved.</p>
        <button mat-raised-button color="primary" routerLink="/dashboard">
          <mat-icon>home</mat-icon>
          Back to Dashboard
        </button>
      </div>
    </div>
  `,
  styles: [`
    .not-found-page {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;
      min-height: 400px;
    }

    .not-found-content {
      text-align: center;
      padding: 32px;

      .error-code {
        font-size: 6rem;
        font-weight: 900;
        color: #ECEFF1;
        line-height: 1;
        letter-spacing: -4px;
      }

      .error-icon {
        font-size: 64px;
        width: 64px;
        height: 64px;
        color: #B0BEC5;
        margin-top: -16px;
      }

      h1 {
        font-size: 1.5rem;
        font-weight: 700;
        color: #37474F;
        margin: 16px 0 8px;
      }

      p {
        color: #78909C;
        margin: 0 0 24px;
      }
    }
  `],
})
export class NotFoundComponent {}
