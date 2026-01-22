import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { InputTextarea } from 'primeng/inputtextarea'; // Changed this line
import { ButtonModule } from 'primeng/button';
import { FormsModule } from '@angular/forms';


interface Message {
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
}

@Component({
  selector: 'app-chatbot',
  standalone: true,
  imports: [CommonModule, DialogModule, InputTextarea, ButtonModule, FormsModule],
  templateUrl: './chatbot.component.html',
  styleUrl: './chatbot.component.scss'

})
export class ChatbotComponent {
  @Output() onClose = new EventEmitter<void>();
  
  visible: boolean = true;
  userMessage: string = '';
  messages: Message[] = [
    {
      text: 'Hello! How can I help you today?',
      sender: 'bot',
      timestamp: new Date()
    }
  ];

  onKeyDown(event: Event) {
    const keyboardEvent = event as KeyboardEvent;
    if (keyboardEvent.key === 'Enter' && !keyboardEvent.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  sendMessage() {
    if (!this.userMessage.trim()) return;

    // Add user message
    this.messages.push({
      text: this.userMessage,
      sender: 'user',
      timestamp: new Date()
    });

    // Simulate bot response
    setTimeout(() => {
      this.messages.push({
        text: this.getBotResponse(this.userMessage),
        sender: 'bot',
        timestamp: new Date()
      });
    }, 500);

    this.userMessage = '';
  }

  getBotResponse(message: string): string {
    // Simple bot logic - you can replace this with actual AI/API calls
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
      return 'Hello! How can I assist you today?';
    } else if (lowerMessage.includes('help')) {
      return 'I\'m here to help! What do you need assistance with?';
    } else if (lowerMessage.includes('contact')) {
      return 'You can reach Mr. Manish Gupta at manish.gupta@agarwalpackers.com';
    } else {
      return 'Thank you for your message. Our team will get back to you shortly.';
    }
  }

}
