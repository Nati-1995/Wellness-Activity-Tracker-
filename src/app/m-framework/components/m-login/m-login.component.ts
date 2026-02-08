import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'm-login',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './m-login.component.html',
  styleUrl: './m-login.component.css'
})
export class MLoginComponent {
  rightPanelActive: boolean = false;

  handleSignIn(event: Event): void {
    // 1. Stops the form from submitting/redirecting
    event.preventDefault(); 
    
    // 2. Stops the click from triggering any links wrapping the card
    event.stopPropagation(); 
    
    console.log("Sign-in logic triggered without redirect!");
    // Put your login logic here (e.g., API call)
  }
}
// wellness-sync-ans9za
