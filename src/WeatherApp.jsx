import React, { useEffect, useState } from "react";
import {
  Box,
  TextField,
  Button,
  Typography,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  Divider,
  Fade,
  ToggleButtonGroup,
  ToggleButton,
  Skeleton,
  useMediaQuery,
  useTheme
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import ScheduleIcon from '@mui/icons-material/Schedule';
import HourglassBottomIcon from '@mui/icons-material/HourglassBottom';
import axios from "axios";
import "./WeatherApp.css";

import coldSunnyDay from "./assets/cold-sunny-day.jpeg";
import hotSunnyDay from "./assets/hot-sunny-day.jpeg";
import sunnyDay from "./assets/sunny-day.jpg";
import clearNight from "./assets/clear-night.jpg";
import coldClearNight from "./assets/cold-clear-night.jpeg";
import cloudyDay from "./assets/cloudy-day.jpg";
import coldCloudyDay from "./assets/cold-cloudy-day.jpeg";
import cloudyNight from "./assets/cloudy-night.jpg";
import rainyDay from "./assets/rainy-day.jpg";
import rainyNight from "./assets/rainy-night.jpg";
import snowyDay from "./assets/snowy-day.jpg";
import snowyNight from "./assets/snowy-night.jpg";
import thunderDay from "./assets/thunder-day.jpg";
import thunderNight from "./assets/thunder-night.jpeg";
import defaultDay from "./assets/default-day.jpg";
import defaultNight from "./assets/default-night.jpg";

const responsiveStyles = {
  card: {
    width: { xs: '92vw', sm: '85vw', md: '75vw', lg: '500px' },
    maxWidth: '550px',
    margin: '8px auto',
    overflow: 'hidden',
    maxHeight: '580px',
  },
  header: {
    flexDirection: { xs: 'column', sm: 'row' },
    gap: { xs: '8px', sm: '0' }
  },
  searchContainer: {
    flexDirection: { xs: 'column', sm: 'row' }
  },
  temperature: {
    fontSize: { xs: '2.5rem', sm: '3rem' }
  },
  viewButtons: {
    fontSize: { xs: '0.65rem', sm: '0.8rem' },
    padding: { xs: '6px 8px', sm: '8px 16px' }
  },
  forecastGrid: {
    gridTemplateColumns: { 
      xs: 'repeat(2, 1fr)', 
      sm: 'repeat(3, 1fr)', 
      md: 'repeat(4, 1fr)',
      lg: 'repeat(4, 1fr)' 
    }
  }
};

const WEATHER_API_URL = "https://api.openweathermap.org/data/2.5/weather";
const FORECAST_API_URL = "https://api.openweathermap.org/data/2.5/forecast";
const WEATHER_API_KEY = "f390a965452f6e46ee03a399e108eb58";
const DEFAULT_CITY = "New Delhi";
const FALLBACK_CITY = "Dankaur"; 

const getBackground = (weatherCondition, timeOfDay, temperature) => {
  const isCold = temperature < 10;
  const isHot = temperature >= 25;

  const backgrounds = {
    clear: {
      day: isCold ? coldSunnyDay : isHot ? hotSunnyDay : sunnyDay,
      night: isCold ? coldClearNight : cloudyNight
    },
    clouds: {
      day: isCold ? coldCloudyDay : cloudyDay,
      night: clearNight
    },
    rain: {
      day: rainyDay,
      night: rainyNight
    },
    snow: {
      day: snowyDay,
      night: snowyNight
    },
    thunderstorm: {
      day: thunderDay,
      night: thunderNight
    },
    default: {
      day: defaultDay,
      night: defaultNight
    }
  };

  return backgrounds[weatherCondition?.toLowerCase()]?.[timeOfDay] || backgrounds.default[timeOfDay];
};

const getCardStyle = (weatherCondition, timeOfDay, temperature) => {
  const isCold = temperature < 10;
  const isHot = temperature >= 30;
  const isNight = timeOfDay === 'night';

  // Base glass effect
  let background = 'rgba(255, 255, 255, 0.15)';
  let borderColor = 'rgba(255, 255, 255, 0.2)';

  // Weather-specific adjustments
  if (weatherCondition === 'rain') {
    background = isNight ? 'rgba(0, 0, 50, 0.25)' : 'rgba(100, 100, 255, 0.2)';
  } else if (weatherCondition === 'thunderstorm') {
    background = 'rgba(50, 50, 100, 0.3)';
  } else if (weatherCondition === 'snow') {
    background = 'rgba(200, 240, 255, 0.25)';
  } else if (isHot) {
    background = isNight ? 'rgba(150, 50, 0, 0.2)' : 'rgba(255, 150, 50, 0.2)';
  } else if (isCold) {
    background = isNight ? 'rgba(50, 100, 150, 0.25)' : 'rgba(150, 200, 255, 0.2)';
  } else if (isNight) {
    background = 'rgba(0, 0, 0, 0.25)';
  }

  return {
    background,
    backdropFilter: 'blur(12px)',
    border: `1px solid ${borderColor}`,
    color: 'white'
  };
}; 


const getLocalTime = (timezoneOffset) => {
  const nowUTC = new Date(new Date().toUTCString().slice(0, -4));
  const localTime = new Date(nowUTC.getTime() + timezoneOffset * 1000);
  return localTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const getBackgroundBrightness = (backgroundImage) => {
  const darkBackgrounds = [
    'night', 'rain', 'thunder', 
    'cold-clear-night', 'cold-cloudy-day', 
    'cloudy-night', 'snowy-night', 'rainy-night'
  ];
  return darkBackgrounds.some(keyword => backgroundImage.includes(keyword)) ? 'dark' : 'light';
};

const WeatherApp = () => {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [hourlyForecast, setHourlyForecast] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [background, setBackground] = useState(defaultDay);
  const [view, setView] = useState("current");
  const [forecastLoading, setForecastLoading] = useState(false);
  const [unit, setUnit] = useState("metric");

  const theme = useTheme();
  const isSmallScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const isVerySmallScreen = useMediaQuery('(max-width:320px)');

  const handleUnitChange = (_, newUnit) => {
    if (newUnit) {
      setUnit(newUnit);
      if (weather?.city) fetchWeather(weather.city, newUnit);
    }
  };

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async ({ coords }) => await fetchWeatherByCoords(coords.latitude, coords.longitude),
        async () => await fetchWeather(DEFAULT_CITY)
      );
    } else {
      fetchWeather(FALLBACK_CITY);
    }
  }, []);

  useEffect(() => {
    const body = document.body;
    body.style.backgroundImage = `url(${background})`;
    body.style.backgroundSize = "cover";
    body.style.backgroundPosition = "center center";
    body.style.backgroundAttachment = "fixed";
    body.style.backgroundRepeat = "no-repeat";
    body.style.transition = "background 0.5s ease-in-out";
    body.style.position = "fixed";
    body.style.top = "0";
    body.style.left = "0";
    body.style.right = "0";
    body.style.bottom = "0";
    body.style.height = "100vh";
    body.style.width = "100vw";
    body.style.margin = "0";
    body.style.padding = "0";
    body.style.overflow = "hidden";
  }, [background]);

  const fetchWeatherByCoords = async (lat, lon) => {
    setLoading(true);
    try {
    const res = await axios.get(`${WEATHER_API_URL}?lat=${lat}&lon=${lon}&appid=${WEATHER_API_KEY}&units=${unit}`);
    if (res.data.name.toLowerCase().includes("belanganj")) {
      await fetchWeather(FALLBACK_CITY);
    } else {
      updateWeatherState(res.data);
    }
  } catch {
    setError("Failed to fetch weather.");
    await fetchWeather(FALLBACK_CITY);
  }
  setLoading(false);
};

  const fetchWeather = async (cityName, unitSystem = unit) => {
    if (!cityName.trim()) return setError("City name cannot be empty!");
    setLoading(true);
    try {
      const res = await axios.get(`${WEATHER_API_URL}?q=${cityName}&appid=${WEATHER_API_KEY}&units=${unitSystem}`);
      updateWeatherState(res.data);
      setError("");
      setView("current");
    } catch {
      setError("Failed to fetch weather. Try again.");
    }
    setCity("");
    setLoading(false);
  };

  const fetchForecast = async (cityName) => {
    setForecastLoading(true);
    try {
      const res = await axios.get(`${FORECAST_API_URL}?q=${cityName}&appid=${WEATHER_API_KEY}&units=${unit}`);
      const forecastData = res.data.list;
      const daily = [];
      const daysAdded = new Set();
      forecastData.forEach(item => {
        const date = new Date(item.dt * 1000).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
        if (!daysAdded.has(date)) {
          daysAdded.add(date);
          daily.push({ date, temp: item.main.temp, icon: item.weather[0].icon, description: item.weather[0].description });
        }
      });
      setForecast(daily.slice(0, 5));
    } catch {
      setError("Failed to fetch forecast data.");
    }
    setForecastLoading(false);
  };

  const fetchHourlyForecast = async (cityName) => {
    try {
      const res = await axios.get(`${FORECAST_API_URL}?q=${cityName}&appid=${WEATHER_API_KEY}&units=${unit}`);
      setHourlyForecast(res.data.list.slice(0, 8));
    } catch {
      setError("Failed to fetch hourly forecast.");
    }
  };

  const updateWeatherState = (data) => {
    const now = new Date();
    const localTime = new Date(now.getTime() + data.timezone * 1000);
    const hour = localTime.getUTCHours();
    const time = hour >= 6 && hour < 18 ? "day" : "night";
    const temp = data.main?.temp;
    const weatherCondition = data.weather?.[0]?.main.toLowerCase();

    const cardStyle = getCardStyle(weatherCondition, time, temp);

    const backgroundImgs = getBackground(data.weather?.[0]?.main, time, temp);
    const brightness = getBackgroundBrightness(backgroundImgs);
    
    setBackground(backgroundImgs);
    document.body.classList.toggle('dark-background', brightness === 'dark');

    setWeather({
      city:data.name,
      timezone: data.timezone,
      temperature: temp,
      feels_like: data.main.feels_like,
      temp_min: data.main.temp_min,
      temp_max: data.main.temp_max,
      humidity: data.main.humidity,
      pressure: data.main.pressure,
      wind_speed: data.wind.speed,
      description: data.weather?.[0]?.description,
      icon: data.weather?.[0]?.icon ? `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png` : null,
      cardStyle: {
        ...cardStyle, 
        color: 'inherit' 
      },
      brightness
    });

    const backgroundImg = getBackground(data.weather?.[0]?.main, time, temp);
    setBackground(backgroundImg);
  };

  const switchToForecast = async () => {
    if (weather?.city) await fetchForecast(weather.city);
    setView("forecast");
  };

  const switchToHourly = async () => {
    if (weather?.city) await fetchHourlyForecast(weather.city);
    setView("hourly");
  };

  return (
    <Box className="weather-app-container" style={{ 
      backgroundImage: `url(${background})`,
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center', // This centers the card vertically
      minHeight: '100vh',
      padding: '6px',
      boxSizing: 'border-box',
      overflow: 'hidden'
    }}>
      <Card className="weather-card" sx={{
        ...responsiveStyles.card,
        background: weather?.cardStyle?.background || 'rgba(255, 255, 255, 0.15)',
        backdropFilter: 'blur(8px)',
        borderRadius: '16px',
        width: isVerySmallScreen ? '95vw' : { xs: '90vw', sm: '85vw', md: '75vw', lg: '550px' },
        maxWidth: isVerySmallScreen ? '310px' : '500px',
        margin: 'auto',
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto',
        maxHeight: 'none',
        height: 'auto',
        color: weather?.brightness === 'dark' ? 'white' : 'rgba(0, 0, 0, 0.87)',
        border: `1px solid ${weather?.brightness === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.12)'}`,
        '@media (min-width: 321px) and (max-width: 375px) and (max-height: 621px)': {
          maxWidth: '355px',
          maxHeight: 'none',
          height: 'auto'
        },
        '@media (max-height: 620px)': {
          maxHeight: '98vh',
          
        }
      }}>
        <CardContent sx={{
          flex: '1 1 auto',
          width: 'calc(100% - 24px)',
          maxWidth: '550px',
          // maxHeight: 'none',
          // minHeight: 'auto',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'visible',
          transform: 'translateZ(0)',
          padding: isVerySmallScreen ? '6px' : '10px',
          gap: '8px', // Add consistent gap between elements
          '& > *': {
            flexShrink: 0 // Prevent elements from shrinking
          },
          '&::-webkit-scrollbar': {
            width: '6px',
            display: 'none'
          },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: 'rgba(255,255,255,0.3)',
            borderRadius: '3px',
          }
        }}>
          <Box className="header-container" sx={{
            ...responsiveStyles.header,
            '@media (min-width: 321px) and (max-width: 375px) and (max-height: 621px)': {
              ...responsiveStyles.header375,
              marginTop: '8px',
              marginBottom: '12px',
            },
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '8px',
            marginBottom: '8px',
            padding: '2px',
            borderRadius: '8px',
            flexDirection: isVerySmallScreen ? 'column' : 'row',
            gap: isVerySmallScreen ? '6px' : '0'
          }}>
            <ToggleButtonGroup
              value={unit}
              exclusive
              onChange={handleUnitChange}
              size="small"
              sx={{
                '& .MuiToggleButton-root': {
                  color: weather?.brightness === 'dark' ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.9)',
                  backgroundColor: 'transparent',
                  borderColor: weather?.brightness === 'dark' ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.23)',
                  '&.Mui-selected': {
                    backgroundColor: weather?.brightness === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.1)',
                    color: weather?.brightness === 'dark' ? 'white' : 'black',
                    '&:hover': {
                      backgroundColor: weather?.brightness === 'dark' ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.15)'
                    }
                  },
                  '&:hover': {
                    backgroundColor: weather?.brightness === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                    color: weather?.brightness === 'dark' ? 'white' : 'black'
                  },
                  padding: isVerySmallScreen ? '4px 8px' : '6px 12px',
                  fontSize: isVerySmallScreen ? '0.75rem' : '0.875rem',
                  fontWeight: 'bold',
                  borderRadius: '4px',
                  transition: 'all 0.2s ease'
                }
              }}
            >
              <ToggleButton value="metric">°C</ToggleButton>
              <ToggleButton value="imperial">°F</ToggleButton>
            </ToggleButtonGroup>
            <Typography variant="h5" sx={{
              fontWeight: 'bold',
              fontFamily: 'cursive',
              fontSize: '21px',
              color: weather?.brightness === 'dark' ? 'white' : 'rgba(0, 0, 0, 0.87)'
            }}>
              Weather App🌦️
            </Typography>
          </Box>
          
          <Box className="search-container" sx={{
            ...responsiveStyles.searchContainer,
            display: 'flex',
            gap: '6px',
            marginBottom: '10px',
            flexDirection: 'row !important',
          }}>
            <TextField
              fullWidth
              variant="outlined"
              placeholder="Enter City Name"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && fetchWeather(city)}
              sx={{
                '& .MuiOutlinedInput-root': {
                  backgroundColor: 'white',
                  color: 'black',
                  '& input': {
                    backgroundColor: 'wh',
                  },
                  '& fieldset': {
                    borderColor: 'rgba(0, 0, 0, 0.23)',
                  },
                  '&:hover fieldset': {
                    borderColor: 'rgba(0, 0, 0, 0.5)',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#1976d2',
                  },
                },
                '& .MuiInputLabel-root': {
                  color: 'rgba(0, 0, 0, 0.6)',
                },
                '& .MuiInputBase-input': {
                  '&::placeholder': {
                    color: 'rgba(0, 0, 0, 0.4)',
                  },
                  fontSize: isVerySmallScreen ? '0.9rem' : '1rem'
                },
              }}
              size={isVerySmallScreen ? "small" : "medium"}
            />
            <Button 
              variant="contained" 
              onClick={() => fetchWeather(city)}
              sx={{
                backgroundColor: '#1976d2', 
                color: 'white',
                minWidth: '56px',
                '&:hover': {
                  backgroundColor: '#1565c0',
                },
              }}
            >
              <SearchIcon />
            </Button>
          </Box>

          <Box className="view-buttons-container" sx={{
            display: 'flex',
            gap: '4px',
            justifyContent: 'center',
            marginBottom: '6px',
            borderRadius: '15px',
            flexWrap: 'wrap'
          }}>
            <Button 
              variant={view === "current" ? "contained" : "outlined"} 
              onClick={() => setView("current")}
              sx={{
                color: weather?.brightness === 'dark' ? 'white' : '#111',
                borderColor: weather?.brightness === 'dark' 
                  ? 'rgba(255, 255, 255, 0.5)' 
                  : 'rgba(0, 0, 0, 0.3)',
                backgroundColor: view === "current" 
                  ? (weather?.brightness === 'dark' 
                      ? 'rgba(255, 255, 255, 0.25)' 
                      : 'rgba(0, 0, 0, 0.15)') 
                  : 'transparent',
                '&:hover': {
                  backgroundColor: weather?.brightness === 'dark' 
                    ? 'rgba(255, 255, 255, 0.35)' 
                    : 'rgba(0, 0, 0, 0.1)'
                },
                '@media (min-width: 321px) and (max-width: 375px) and (max-height: 621px)': {
                  ...responsiveStyles.viewButtons375,
                  padding: '7px 12px'
                },
                textTransform: 'uppercase',
                fontWeight: 'bold',
                padding: isVerySmallScreen ? '4px 8px' : '8px 16px',
                fontSize: isVerySmallScreen ? '0.65rem' : '0.8rem',
                letterSpacing: '0.5px'
              }}
            >
              CURRENT
            </Button>
            <Button 
              variant={view === "hourly" ? "contained" : "outlined"} 
              onClick={switchToHourly}
              sx={{
                color: weather?.brightness === 'dark' ? 'white' : '#111',
                borderColor: weather?.brightness === 'dark' 
                  ? 'rgba(255, 255, 255, 0.5)' 
                  : 'rgba(0, 0, 0, 0.3)',
                backgroundColor: view === "hourly" 
                  ? (weather?.brightness === 'dark' 
                      ? 'rgba(255, 255, 255, 0.25)' 
                      : 'rgba(0, 0, 0, 0.15)') 
                  : 'transparent',
                '&:hover': {
                  backgroundColor: weather?.brightness === 'dark' 
                    ? 'rgba(255, 255, 255, 0.35)' 
                    : 'rgba(0, 0, 0, 0.1)'
                },
                textTransform: 'uppercase',
                fontWeight: 'bold',
                padding: isVerySmallScreen ? '4px 8px' : '8px 16px',
                fontSize: isVerySmallScreen ? '0.65rem' : '0.8rem',
                letterSpacing: '0.5px',
                '& .MuiButton-startIcon': {
                  color: weather?.brightness === 'dark' ? 'white' : '#111',
                  marginRight: isVerySmallScreen ? '2px' : '4px'
                }
              }}
              startIcon={!isVerySmallScreen && <HourglassBottomIcon />}
            >
              HOURLY
            </Button>
            <Button 
              variant={view === "forecast" ? "contained" : "outlined"} 
              onClick={switchToForecast}
              sx={{
                color: weather?.brightness === 'dark' ? 'white' : '#111',
                borderColor: weather?.brightness === 'dark' 
                  ? 'rgba(255, 255, 255, 0.5)' 
                  : 'rgba(0, 0, 0, 0.3)',
                backgroundColor: view === "forecast" 
                  ? (weather?.brightness === 'dark' 
                      ? 'rgba(255, 255, 255, 0.25)' 
                      : 'rgba(0, 0, 0, 0.15)') 
                  : 'transparent',
                '&:hover': {
                  backgroundColor: weather?.brightness === 'dark' 
                    ? 'rgba(255, 255, 255, 0.35)' 
                    : 'rgba(0, 0, 0, 0.1)'
                },
                textTransform: 'uppercase',
                fontWeight: 'bold',
                padding: '8px 16px',
                fontSize: '0.8rem',
                letterSpacing: '0.5px',
                '& .MuiButton-startIcon': {
                  color: weather?.brightness === 'dark' ? 'white' : '#111'
                }
              }}
              startIcon={<CalendarTodayIcon />}
            >
              5-DAY
            </Button>
          </Box>

        {error && (
          <div className="force-red-error">
            {error}
          </div>
        )}
          {loading && <CircularProgress />}

          {weather && !loading && (
            <>
              {view === "current" && (
                <Fade in={true}>
                  <Box className="weather-content" sx={{
                    flex: '0 1 auto',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    padding: '0 4px 4px 4px',
                    gap: '6px'  
                  }}>
                    <Box className="city-time-header">
                      <Typography variant="h4" className="city-name">
                        {weather.city}
                      </Typography>
                      <Typography variant="body1" className="current-time">
                        <AccessTimeIcon fontSize="small" sx={{ marginRight: '4px' }} />
                        {getLocalTime(weather.timezone)}
                      </Typography>
                    </Box>

                    <Box className="temperature-display">
                      {weather?.icon && (
                        <img 
                          src={weather.icon} 
                          alt="Weather icon" 
                          className="weather-icon" 
                          style={{ width: '60px', height: '60px' }} 
                        />
                      )}
                      <Typography variant="h1" className="temperature" sx={{ 
                        ...responsiveStyles.temperature,
                        '@media (min-width: 321px) and (max-width: 375px) and (max-height: 621px)': {
                          fontSize: '2.2rem'
                        },
                        fontWeight: 'bold',
                        lineHeight: '1',
                        margin: '2px 0'
                      }}>
                        {Math.round(weather.temperature)}°{unit === 'metric' ? 'C' : 'F'}
                      </Typography>
                      <Typography variant="body1" className="feels-like">
                        Feels like: {Math.round(weather.temperature)}°{unit === 'metric' ? 'C' : 'F'}
                      </Typography>
                      <Typography variant="body1" className="weather-description">
                        {weather.description}
                      </Typography>
                    </Box>

                    <Divider className="weather-divider" />
                      
                      <Box sx={{
                        display: 'grid',
                        paddingTop: '0px',
                        gridTemplateColumns: 'repeat(2, 1fr)',
                        gap: '4px',
                        padding: '2px',
                        fontSize: '0.2rem',
                        '& > div': {
                          display: 'flex',
                          alignItems: 'flexStart !important',
                          alignItems: 'center',
                          gap: '2px',
                          fontSize: '0.8rem'
                        }
                      }}>
                        <Box>
                          <Typography variant="body2" noWrap fontSize="0.8rem"> 🔥Max:</Typography>
                          <Typography variant="body2" noWrap fontSize="0.8rem">{Math.round(weather.temp_max)}°{unit === 'metric' ? 'C' : 'F'}</Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" noWrap fontSize="0.8rem"> 🔥Min:</Typography>
                          <Typography variant="body2" noWrap fontSize="0.8rem">{Math.round(weather.temp_min)}°{unit === 'metric' ? 'C' : 'F'}</Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" noWrap fontSize="0.8rem"> 💨 Wind:</Typography>
                          <Typography variant="body2" noWrap fontSize="0.8rem">{weather.wind_speed} {unit === 'metric' ? 'm/s' : 'mph'}</Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" noWrap fontSize="0.8rem"> 💦 Humidity:</Typography>
                          <Typography variant="body2" noWrap fontSize="0.8rem">{weather.humidity}%</Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" noWrap fontSize="0.8rem"> 🏋️ Pressure:</Typography>
                          <Typography variant="body2" noWrap fontSize="0.8rem">{weather.pressure} hPa</Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" noWrap fontSize="0.8rem"> 👁️ Feels like:</Typography>
                          <Typography variant="body2" noWrap fontSize="0.8rem">{Math.round(weather.feels_like)}°{unit === 'metric' ? 'C' : 'F'}</Typography>
                        </Box>
                      </Box>
                  </Box>
                </Fade>
              )}

              {view === "hourly" && (
                <Fade in={true}>
                  <Box sx={{
                    display: 'grid',
                    ...responsiveStyles.hourlyForecastGrid,
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: '5px',
                    padding: '12px 0'
                  }}>
                    {hourlyForecast.map((hour, idx) => (
                      <Card key={idx} sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '6px',
                        backgroundColor: weather?.brightness === 'dark' ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.2)',
                        borderRadius: '8px',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.1)',
                        minHeight: '80px' 
                      }}>
                        <Typography variant="body2" fontWeight="bold" sx={{ fontSize: '0.85rem' }}>
                          {new Date(hour.dt * 1000).getHours()}:00
                        </Typography>
                        <Box sx={{ margin: '4px 0' }}>
                          <img 
                            src={`https://openweathermap.org/img/wn/${hour.weather[0].icon}.png`} 
                            alt="weather icon"
                            style={{ width: '30px', height: '30px' }} // Smaller icon
                          />
                        </Box>
                        <Typography variant="subtitle1" fontWeight="bold" sx={{ fontSize: '0.95rem' }}>
                          {Math.round(hour.main.temp)}°{unit === 'metric' ? 'C' : 'F'}
                        </Typography>
                      </Card>
                    ))}
                  </Box>
                </Fade>
              )}

              {view === "forecast" && (
                <Fade in={true}>
                  <Box sx={{
                    display: 'grid',
                    ...responsiveStyles.forecastGrid,
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: { xs: '4px', sm: '8px' },
                    padding: { xs: '8px 0', sm: '12px 0' }
                  }}>
                    {forecast.map((day, idx) => (
                      <Card key={idx} sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        padding: '7px',
                        backgroundColor: weather?.brightness === 'dark' ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.2)',
                        borderRadius: '6px',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                        minHeight: '90px' 
                      }}>
                        <Typography variant="body2" fontWeight="light" sx={{ fontSize: '0.67rem', lineHeight: '1.2',  }}>
                          {day.date.split(',')[0]} , {day.date.split(',')[1].trim()}
                        </Typography>
                        <Box sx={{ marginTop: '4px' }}>
                          <img 
                            src={`https://openweathermap.org/img/wn/${day.icon}.png`} 
                            alt="weather icon"
                            style={{ width: '30px', height: '30px' }} 
                          />
                        </Box>
                        <Typography variant="h6" sx={{ fontSize: '0.9rem', margin: '2px 0' }}>
                          {Math.round(day.temp)}°{unit === 'metric' ? 'C' : 'F'}
                        </Typography>
                        <Typography variant="caption" sx={{ 
                          textAlign: 'center',
                          textTransform: 'capitalize',
                          opacity: 0.8,
                          fontSize: '0.6rem',
                          lineHeight: '1.1'
                        }}>
                          {day.description}
                        </Typography>
                      </Card>
                    ))}
                  </Box>
                </Fade>
              )}

            </>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

export default WeatherApp;