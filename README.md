# GigAid - Gig Worker Safety & Earnings Platform

A mobile-first web application designed to help delivery and gig workers track earnings, monitor safety risks, report issues, and access real-time alerts.

## 🚀 Features

### 1. **Safety Dashboard**
- Real-time fatigue analysis with visual gauges
- SOS emergency button with press-and-hold activation
- Live weather forecasts with rain alerts
- Traffic density monitoring with route visualization
- Daily safety score with circular progress indicator
- Real-time safety alerts (fatigue, weather, traffic)

### 2. **Earnings Tracker**
- Add and track individual rides
- Weekly earnings visualization
- Flag unfair pay patterns automatically
- Platform-wise earnings breakdown

### 3. **Profile Management**
- User information and statistics
- Settings and preferences
- Notification controls

### 4. **Modern UI/UX**
- Dark theme with neon green accents (#00ff9f)
- Glassmorphism design patterns
- Smooth animations with Framer Motion
- Mobile-first responsive design
- Bottom navigation for easy access

## 🛠️ Tech Stack

- **Frontend Framework:** React 18
- **Build Tool:** Vite
- **Styling:** Tailwind CSS
- **Animations:** Framer Motion
- **Routing:** React Router DOM
- **Charts:** Recharts
- **Icons:** Lucide React

## 📦 Installation

1. **Install Dependencies**
```bash
npm install
```

2. **Start Development Server**
```bash
npm run dev
```

3. **Build for Production**
```bash
npm run build
```

4. **Preview Production Build**
```bash
npm run preview
```

## 📁 Project Structure

```
gigaid-app/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── Layout.jsx
│   │   ├── FatigueCard.jsx
│   │   ├── SOSButton.jsx
│   │   ├── WeatherCard.jsx
│   │   ├── TrafficDensityCard.jsx
│   │   ├── SafetyScoreCard.jsx
│   │   └── AlertCard.jsx
│   ├── pages/               # Page components
│   │   ├── HomePage.jsx
│   │   ├── EarningsPage.jsx
│   │   ├── SafetyPage.jsx
│   │   └── ProfilePage.jsx
│   ├── services/            # API and business logic
│   │   ├── weatherService.js
│   │   └── alertService.js
│   ├── hooks/               # Custom React hooks
│   │   └── useFatigue.js
│   ├── utils/               # Helper functions
│   │   └── helpers.js
│   ├── App.jsx              # Main app component
│   ├── main.jsx             # Entry point
│   └── index.css            # Global styles
├── public/                  # Static assets
├── index.html               # HTML template
├── package.json
├── vite.config.js
├── tailwind.config.js
└── postcss.config.js
```

## 🎨 Design System

### Colors
- **Primary:** #00ff9f (Neon Green)
- **Dark Background:** #0a0e1a
- **Card Background:** #141824
- **Danger:** #ff4757
- **Warning:** #ffa502

### Typography
- **Primary Font:** Inter
- **Monospace Font:** Space Mono

### Components
- **Glass Cards:** Glassmorphism with backdrop blur
- **Gradients:** Used for buttons and highlights
- **Shadows:** Glow effects for primary elements
- **Animations:** Smooth transitions and micro-interactions

## 🔧 Customization

### Connect to Real APIs

#### Weather API
Edit `src/services/weatherService.js`:
```javascript
export const getWeather = async (city, apiKey) => {
  const response = await fetch(
    `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}`
  )
  // ... handle response
}
```

#### Firebase Integration
1. Install Firebase: `npm install firebase`
2. Create `src/services/firebaseConfig.js`
3. Connect to Firestore for data persistence

#### Google Maps
1. Get API key from Google Cloud Console
2. Add to `TrafficDensityCard.jsx` for real map rendering

## 🎯 Next Steps

### Phase 1: Backend Integration
- [ ] Set up Firebase Authentication
- [ ] Create Firestore collections (users, rides, alerts, reports)
- [ ] Implement real-time data sync

### Phase 2: AI Features
- [ ] Integrate Gemini API for complaint analysis
- [ ] Add pattern detection for risky behaviors
- [ ] Generate personalized safety recommendations

### Phase 3: Advanced Features
- [ ] Google Maps route optimization
- [ ] Voice-to-text for reports
- [ ] Push notifications
- [ ] Offline mode with service workers
- [ ] Export earnings as PDF reports

### Phase 4: Community Features
- [ ] Community tips section
- [ ] Rider forums
- [ ] Platform rating system
- [ ] Shared safety alerts

## 📱 Mobile Optimization

- Designed mobile-first with bottom navigation
- Touch-friendly buttons (min 44px)
- Optimized for 375px - 428px viewport widths
- Gesture support (swipe, press-and-hold)
- PWA ready (add manifest.json for installation)

## 🔒 Security Considerations

- Implement proper authentication
- Encrypt sensitive user data
- Use HTTPS in production
- Sanitize user inputs
- Rate limiting for API calls

## 📄 License

This project is for educational and non-commercial use.

## 🤝 Contributing

Contributions are welcome! Please follow these steps:
1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a pull request

## 📞 Support

For issues or questions, please create an issue in the repository.

---

**Built with ❤️ for gig workers everywhere**
