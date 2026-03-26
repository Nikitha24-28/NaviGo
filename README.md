# NaviGo – AI Powered Itinerary Planner

NaviGo is an AI-powered travel itinerary planner that generates personalized trip plans using Large Language Models (LLMs). Built with React and powered by Groq for ultra-fast AI inference, it delivers intelligent travel plans in seconds.

---

## Overview

Trip planning can be overwhelming, involving multiple platforms and endless research. NaviGo simplifies this by:

- Generating personalized itineraries instantly  
- Understanding user preferences using AI  
- Providing structured, day-wise travel plans  
- Ensuring a smooth and secure login experience with Firebase  

---

## Problem Statement

Traditional travel planning suffers from:
- Lack of personalization  
- Time-consuming research  
- Inefficient scheduling  
- Fragmented tools  

NaviGo solves this by delivering **AI-generated, user-centric travel plans in a single interface**.

---

## Features

- 🤖 AI-powered itinerary generation (Groq LLM)  
- 🔐 Secure Google Authentication using Firebase  
- 📍 Personalized recommendations based on user input  
- ⏱ Day-wise structured travel plans  
- ⚡ Fast AI responses using Groq API  
- 🎯 Customization based on budget, duration, and interests  
- 🌐 Clean and responsive UI (React)  

---

## System Architecture

User Input (React UI)
↓
Firebase Authentication (Google Sign-In)
↓
Groq API (LLM Processing)
↓
AI-Generated Itinerary
↓
Rendered in UI


---

## Tech Stack

### Frontend
- React.js  
- HTML, CSS, JavaScript  

### AI Integration
- Groq API (LLM-based itinerary generation)  

### Authentication
- Firebase Authentication (Google Sign-In)  

---

## How It Works

1. **User Login**
   - Users authenticate securely using Google via Firebase  

2. **Input Preferences**
   - Destination  
   - Budget  
   - Duration  
   - Interests (food, adventure, culture, etc.)  

3. **AI Processing**
   - Inputs are sent to Groq API  
   - LLM generates a personalized itinerary  

4. **Output**
   - Day-wise travel plan displayed in UI  

---
