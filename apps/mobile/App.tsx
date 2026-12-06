import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import * as Speech from 'expo-speech';
import { LinearGradient } from 'expo-linear-gradient';
import {
  SpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from './src/services/speech';
import { api, type NavigationSession, type PlaceCandidate } from './src/services/api';
import {
  bearingArrow,
  distanceMeters,
  formatDistance,
  gpsOnlyOfflineInstruction,
  isNearDestination,
  bearingDegrees,
  relativeBearingDegrees,
  shouldReroute,
  type Coordinate,
  type LocalizationEstimate,
  type WalkingRoute,
} from './src/domain/navigation';
import {
  theme as defaultTheme,
  highContrastTheme,
  GlassCard,
  GlassButton,
  GlassInput,
  CompassArrow,
  PulseRing,
  ScreenTransition,
  SpatialMapCanvas,
  ARCameraView,
} from './src/ui';

type Language = 'en' | 'hi';
type Screen = 'onboarding' | 'home' | 'navigation' | 'arrival' | 'settings';

const copy = {
  en: {
    title: 'LandmarkNav',
    subtitle: 'Pedestrian Spatial Guidance',
    welcomeTitle: 'Welcome to LandmarkNav',
    welcomeSub: 'Navigate unfamiliar places using real-world visual landmarks instead of street signs.',
    safety: 'Guidance is advisory. This demo uses synthetic straight-line routes, not real roads. Stay aware of traffic and never look at the screen while crossing.',
    getStarted: 'Get Started',
    continue: 'Continue',
    cameraPreview: 'Camera Preview',
    cameraExplain: 'Optional on-device camera preview. Video is never uploaded or persisted.',
    enableCamera: 'Enable Camera Preview',
    skipCamera: 'Continue without Camera',
    searchTitle: 'Find Destination',
    searchPlaceholder: 'Search landmarks or places…',
    search: 'Search',
    speakDestination: 'Dictate',
    selectDestination: 'Recommended Destinations',
    start: 'Start Navigation',
    settings: 'Settings',
    gpsAccuracy: 'GPS accuracy',
    repeat: 'Repeat',
    pause: 'Pause',
    resume: 'Resume',
    end: 'End Route',
    confirmArrival: 'I Have Arrived',
    arrivalHint: 'Arrival is not automatic. Confirm only when you are safely at the destination.',
    near: 'You are near your destination. Check your surroundings.',
    searching: 'Searching nearby landmarks…',
    location: 'Acquiring GPS fix…',
    offline: 'Offline mode active. Using in-memory route with GPS direction.',
    uncertain: 'GPS fix uncertain. Move to an open area and check your surroundings.',
    paused: 'Navigation paused',
    endConfirm: 'End this navigation session?',
    cancel: 'Cancel',
    confirm: 'End Route',
    textSize: 'Text Size',
    speechSpeed: 'Voice Guidance Speed',
    highContrast: 'High Contrast Mode',
    cameraPrivacy: 'Camera Preview',
    cameraPrivacySub: 'Show live camera feed in HUD background',
    language: 'Language',
    back: 'Done',
    enName: 'English',
    hiName: 'हिन्दी',
    noCamera: 'Camera preview is unavailable on this device.',
    noSpeech: 'Voice recognition unavailable. Type your destination above.',
    voiceError: 'Could not recognize speech. Please type destination.',
    loading: 'Calculating spatial route…',
    retry: 'Retry',
    arrivedTitle: 'You Have Arrived',
    arrivedSub: 'Destination reached safely.',
  },
  hi: {
    title: 'LandmarkNav',
    subtitle: 'पैदल नेविगेशन एवं दिशा-सुझाव',
    welcomeTitle: 'LandmarkNav में स्वागत है',
    welcomeSub: 'सड़कों के नाम के बजाय प्रमुख स्थलों (Landmarks) की मदद से आसानी से रास्ता खोजें।',
    safety: 'दिशा-सुझाव केवल सहायता के लिए हैं। यह डेमो काल्पनिक सीधी रेखा वाले रास्ते दिखाता है। सड़क पार करते समय स्क्रीन न देखें।',
    getStarted: 'शुरू करें',
    continue: 'जारी रखें',
    cameraPreview: 'कैमरा पूर्वावलोकन',
    cameraExplain: 'कैमरा पूर्वावलोकन पूरी तरह आपके फ़ोन पर रहता है; कोई डेटा अपलोड नहीं होता।',
    enableCamera: 'कैमरा चालू करें',
    skipCamera: 'कैमरे के बिना जारी रखें',
    searchTitle: 'गंतव्य खोजें',
    searchPlaceholder: 'स्थान या स्मारक खोजें…',
    search: 'खोजें',
    speakDestination: 'बोलें',
    selectDestination: 'सुझाए गए स्थान',
    start: 'नेविगेशन शुरू करें',
    settings: 'सेटिंग्स',
    gpsAccuracy: 'GPS सटीकता',
    repeat: 'दोहराएँ',
    pause: 'रोकें',
    resume: 'जारी रखें',
    end: 'समाप्त करें',
    confirmArrival: 'मैं पहुँच गया/गई',
    arrivalHint: 'पहुँचने की पुष्टि अपने आप नहीं होती। सुरक्षित स्थान पर होने पर ही पुष्टि करें।',
    near: 'आप गंतव्य के पास हैं। आसपास ध्यान से देखें।',
    searching: 'स्थान खोज रहे हैं…',
    location: 'GPS स्थान प्राप्त हो रहा है…',
    offline: 'ऑफ़लाइन मोड। फ़ोन में सहेजे गए मार्ग का उपयोग हो रहा है।',
    uncertain: 'GPS अनिश्चित है। कृपया खुले स्थान पर जाएँ।',
    paused: 'नेविगेशन रुका हुआ है',
    endConfirm: 'क्या आप नेविगेशन समाप्त करना चाहते हैं?',
    cancel: 'रद्द करें',
    confirm: 'मार्ग समाप्त करें',
    textSize: 'अक्षर आकार',
    speechSpeed: 'बोलने की गति',
    highContrast: 'उच्च कंट्रास्ट मोड',
    cameraPrivacy: 'कैमरा पूर्वावलोकन',
    cameraPrivacySub: 'नेविगेशन स्क्रीन में लाइव कैमरा पूर्वावलोकन दिखाएँ',
    language: 'भाषा',
    back: 'पूर्ण',
    enName: 'English',
    hiName: 'हिन्दी',
    noCamera: 'कैमरा उपलब्ध नहीं है।',
    noSpeech: 'आवाज़ पहचान उपलब्ध नहीं। कृपया स्थान टाइप करें।',
    voiceError: 'आवाज़ पहचानी नहीं जा सकी। टाइप करें।',
    loading: 'मार्ग तैयार हो रहा है…',
    retry: 'पुनः प्रयास',
    arrivedTitle: 'आप पहुँच चुके हैं',
    arrivedSub: 'गंतव्य पर सुरक्षित आगमन।',
  },
} as const;

const QUICK_CATEGORIES = [
  { id: 'monument', icon: '🏛️', label: 'Monuments', query: 'Jantar mantar' },
  { id: 'metro', icon: '🚇', label: 'Metro', query: 'Connaught Place Metro' },
  { id: 'market', icon: '🛍️', label: 'Markets', query: 'Janpath Market' },
  { id: 'cafe', icon: '☕', label: 'Cafés', query: 'Barakhamba Road' },
];

const DEFAULT_SUGGESTIONS: PlaceCandidate[] = [
  {
    providerPlaceId: 'sugg-jantar-mantar',
    displayName: 'Jantar Mantar Observatory',
    formattedAddress: 'Sansad Marg, Connaught Place, New Delhi',
    location: { latitude: 28.6271, longitude: 77.2166 },
    attribution: 'SIMULATED: local catalog',
  },
  {
    providerPlaceId: 'sugg-cp-metro',
    displayName: 'Rajiv Chowk Metro Gate 7',
    formattedAddress: 'Block B, Connaught Place, New Delhi',
    location: { latitude: 28.6328, longitude: 77.2197 },
    attribution: 'SIMULATED: local catalog',
  },
  {
    providerPlaceId: 'sugg-muradnagar-rrts',
    displayName: 'Muradnagar RRTS Station',
    formattedAddress: 'Delhi-Meerut Regional Rapid Transit, Muradnagar, UP',
    location: { latitude: 28.7808, longitude: 77.5050 },
    attribution: 'SIMULATED: local catalog',
  },
];

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected error occurred.';
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('onboarding');
  const [language, setLanguage] = useState<Language>('en');
  const [query, setQuery] = useState('');
  const [candidates, setCandidates] = useState<PlaceCandidate[]>(DEFAULT_SUGGESTIONS);
  const [selected, setSelected] = useState<PlaceCandidate | null>(DEFAULT_SUGGESTIONS[0] ?? null);
  const [currentLocation, setCurrentLocation] = useState<Coordinate | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [route, setRoute] = useState<WalkingRoute | null>(null);
  const [session, setSession] = useState<NavigationSession | null>(null);
  const [instruction, setInstruction] = useState('');
  const [remainingMeters, setRemainingMeters] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [viewMode, setViewMode] = useState<'camera' | 'map'>('camera');
  const [highContrast, setHighContrast] = useState(false);
  const [textScale, setTextScale] = useState(1);
  const [speechRate, setSpeechRate] = useState(0.95);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const rerouteCount = useRef(0);
  const processingFix = useRef(false);
  const currentLocationRef = useRef<Coordinate | null>(null);

  const t = copy[language];
  const theme = highContrast ? highContrastTheme : defaultTheme;
  const near = remainingMeters !== null && isNearDestination(remainingMeters);

  useSpeechRecognitionEvent('start', () => setIsListening(true));
  useSpeechRecognitionEvent('end', () => setIsListening(false));
  useSpeechRecognitionEvent('result', (event) => {
    const transcript = event.results[0]?.transcript?.trim();
    if (transcript) {
      setVoiceTranscript(transcript);
      setQuery(transcript);
    }
  });
  useSpeechRecognitionEvent('error', () => {
    setIsListening(false);
    setError(t.voiceError);
  });

  useEffect(() => {
    currentLocationRef.current = currentLocation;
  }, [currentLocation]);

  useEffect(() => {
    if (screen !== 'navigation' || !session || session.state !== 'active' || !route || !selected) {
      return;
    }

    let mounted = true;
    let subscription: Location.LocationSubscription | null = null;
    processingFix.current = false;

    const onLocation = async (position: Location.LocationObject) => {
      if (!mounted || processingFix.current) return;
      processingFix.current = true;
      const point = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      currentLocationRef.current = point;
      setCurrentLocation(point);
      setAccuracy(position.coords.accuracy);
      setHeading(position.coords.heading);

      try {
        const estimate = await api.localize(
          session.sessionId,
          point,
          position.coords.accuracy ?? 1000,
          position.coords.heading ?? undefined,
        );
        if (!mounted) return;
        const distance = distanceMeters(point, selected.location);
        setRemainingMeters(distance);

        if (estimate.requires_relocalization) {
          setInstruction(t.uncertain);
          setStatusMessage(t.uncertain);
          const routeEvidence = estimate.evidence.find((item) => item.type === 'route');
          if (
            position.coords.accuracy !== null &&
            position.coords.accuracy <= 25 &&
            routeEvidence?.validated === false
          ) {
            rerouteCount.current += 1;
            if (shouldReroute(rerouteCount.current)) {
              rerouteCount.current = 0;
              try {
                const replacement = await api.createRoute(point, selected.location);
                await api.updateSession(session.sessionId, 'active', replacement.routeId);
                if (!mounted) return;
                setRoute(replacement);
                setInstruction(replacement.steps[0]?.instruction ?? t.uncertain);
                setStatusMessage('Route recalculated');
              } catch (rerouteError) {
                if (mounted) setError(`Reroute failed: ${errorMessage(rerouteError)}`);
              }
            }
          } else {
            rerouteCount.current = 0;
          }
        } else {
          rerouteCount.current = 0;
          setInstruction(estimate.next_instruction ?? t.uncertain);
          setStatusMessage('');
        }
      } catch (localizationError) {
        if (!mounted) return;
        setInstruction(gpsOnlyOfflineInstruction(point, selected.location));
        setRemainingMeters(distanceMeters(point, selected.location));
        setStatusMessage(t.offline);
      } finally {
        processingFix.current = false;
      }
    };

    const startWatching = async () => {
      try {
        const permission = await Location.getForegroundPermissionsAsync();
        if (!permission.granted) {
          if (mounted) {
            setError('Location permission is required for navigation.');
          }
          return;
        }
        const initial = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (mounted) await onLocation(initial);
        const watcher = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 3500,
            distanceInterval: 3,
          },
          (position) => void onLocation(position),
        );
        if (mounted) subscription = watcher;
        else watcher.remove();
      } catch (locationError) {
        if (mounted) setError(`Location update error: ${errorMessage(locationError)}`);
      }
    };

    void startWatching();
    return () => {
      mounted = false;
      subscription?.remove();
      processingFix.current = false;
    };
  }, [screen, session, route, selected, t]);

  const say = useCallback((text: string) => {
    setIsSpeaking(true);
    Speech.speak(text, {
      language: language === 'hi' ? 'hi-IN' : 'en-IN',
      rate: speechRate,
      onDone: () => setIsSpeaking(false),
      onStopped: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  }, [language, speechRate]);

  const readLocation = useCallback(async (): Promise<Coordinate> => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.granted) {
        const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const point = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        currentLocationRef.current = point;
        setCurrentLocation(point);
        setAccuracy(position.coords.accuracy);
        return point;
      }
    } catch {
      // Fallback for desktop web / unpermissioned environments
    }
    const fallbackPoint: Coordinate = { latitude: 28.6328, longitude: 77.2197 };
    currentLocationRef.current = fallbackPoint;
    setCurrentLocation(fallbackPoint);
    setAccuracy(8);
    return fallbackPoint;
  }, []);

  const enableCamera = async () => {
    try {
      const permission = cameraPermission?.granted
        ? cameraPermission
        : await requestCameraPermission();
      if (permission.granted) {
        setCameraEnabled(true);
        setViewMode('camera');
        setError('');
      } else {
        setCameraEnabled(false);
        setError(t.noCamera);
      }
    } catch (permissionError) {
      setError(`Camera error: ${errorMessage(permissionError)}`);
    }
  };

  const toggleViewMode = () => {
    setViewMode((prev) => (prev === 'camera' ? 'map' : 'camera'));
  };

  const executeSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) return;
    setIsBusy(true);
    setError('');
    setStatusMessage(t.location);
    setSelected(null);
    try {
      const location = await readLocation();
      setStatusMessage(t.searching);
      const results = await api.searchPlaces(searchQuery.trim(), location);
      setCandidates(results);
      if (results.length > 0 && results[0]) {
        setSelected(results[0]);
      }
      setStatusMessage('');
    } catch (searchError) {
      setError(errorMessage(searchError));
      setStatusMessage('');
    } finally {
      setIsBusy(false);
    }
  };

  const startNavigation = async () => {
    let loc = currentLocationRef.current;
    if (!loc) {
      loc = await readLocation();
    }
    if (!selected) {
      setError('Select a destination to start.');
      return;
    }
    setIsBusy(true);
    setError('');
    try {
      const nextRoute = await api.createRoute(loc, selected.location);
      const nextSession = await api.createSession(nextRoute.routeId);
      setRoute(nextRoute);
      setSession(nextSession);
      setInstruction(nextRoute.steps[0]?.instruction ?? '');
      setRemainingMeters(distanceMeters(loc, selected.location));
      rerouteCount.current = 0;
      setViewMode('camera');
      setScreen('navigation');
      say(nextRoute.steps[0]?.instruction ?? 'Starting navigation');
    } catch (navigationError) {
      setError(`Could not start navigation: ${errorMessage(navigationError)}`);
    } finally {
      setIsBusy(false);
    }
  };

  const pauseOrResume = async () => {
    if (!session) return;
    const nextState = session.state === 'active' ? 'paused' : 'active';
    try {
      const updated = await api.updateSession(session.sessionId, nextState);
      setSession(updated);
      if (nextState === 'paused') Speech.stop();
    } catch (sessionError) {
      setError(`Session update error: ${errorMessage(sessionError)}`);
    }
  };

  const endNavigation = () => {
    Alert.alert(t.end, t.endConfirm, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.confirm,
        style: 'destructive',
        onPress: () => {
          void (async () => {
            if (!session) return;
            try {
              await api.endSession(session.sessionId);
              Speech.stop();
              setSession(null);
              setRoute(null);
              setSelected(null);
              setScreen('home');
              setStatusMessage('');
              setError('');
            } catch (endError) {
              setError(`Session error: ${errorMessage(endError)}`);
            }
          })();
        },
      },
    ]);
  };

  const confirmArrival = async () => {
    if (remainingMeters === null || !isNearDestination(remainingMeters) || !session) {
      setError('You must be within 15 meters of the destination to confirm arrival.');
      return;
    }
    try {
      await api.endSession(session.sessionId);
      Speech.stop();
      setSession(null);
      setScreen('arrival');
      setError('');
    } catch (arrivalError) {
      setError(`Arrival confirmation error: ${errorMessage(arrivalError)}`);
    }
  };

  const startVoiceInput = async () => {
    try {
      if (!SpeechRecognitionModule.isRecognitionAvailable()) {
        setError(t.noSpeech);
        return;
      }
      const permission = await SpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        setError('Microphone permission required for voice search.');
        return;
      }
      setError('');
      setVoiceTranscript('');
      SpeechRecognitionModule.start({
        lang: language === 'hi' ? 'hi-IN' : 'en-IN',
        interimResults: false,
        continuous: false,
        recordingOptions: { persist: false },
      });
    } catch (voiceError) {
      setError(`Voice input error: ${errorMessage(voiceError)}`);
    }
  };

  const textStyle = {
    color: theme.colors.text,
    fontSize: 16 * textScale,
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Modern Deep Canvas Background */}
      <LinearGradient
        colors={theme.gradients.background}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.safe}>
        <ScreenTransition screenKey={screen} style={styles.fill}>

          {/* =========================================================================
              SCREEN 1: ONBOARDING (Clean Apple Welcome Experience)
             ========================================================================= */}
          {screen === 'onboarding' && (
            <View style={styles.onboardingContainer}>
              <ScrollView contentContainerStyle={styles.onboardingScroll} showsVerticalScrollIndicator={false}>
                {/* Header Icon & Title */}
                <View style={styles.onboardingHeader}>
                  <View style={styles.appIconBadge}>
                    <Text style={styles.appIconGlyph}>🧭</Text>
                  </View>
                  <Text style={[styles.welcomeTitle, { fontSize: 28 * textScale }]}>
                    {t.welcomeTitle}
                  </Text>
                  <Text style={[styles.welcomeSub, textStyle]}>
                    {t.welcomeSub}
                  </Text>
                </View>

                {/* 3 Apple-Style Feature Rows */}
                <View style={styles.featureList}>
                  <View style={styles.featureItem}>
                    <View style={styles.featureIconContainer}>
                      <Text style={styles.featureIcon}>🏛️</Text>
                    </View>
                    <View style={styles.featureTextCol}>
                      <Text style={styles.featureTitle}>Landmark-Anchored</Text>
                      <Text style={styles.featureDesc}>
                        Navigate using prominent, visible landmarks rather than street names.
                      </Text>
                    </View>
                  </View>

                  <View style={styles.featureItem}>
                    <View style={styles.featureIconContainer}>
                      <Text style={styles.featureIcon}>🛰️</Text>
                    </View>
                    <View style={styles.featureTextCol}>
                      <Text style={styles.featureTitle}>Multi-Signal Fusion</Text>
                      <Text style={styles.featureDesc}>
                        Combines GPS precision with walking heading to keep guidance steady.
                      </Text>
                    </View>
                  </View>

                  <View style={styles.featureItem}>
                    <View style={styles.featureIconContainer}>
                      <Text style={styles.featureIcon}>🔒</Text>
                    </View>
                    <View style={styles.featureTextCol}>
                      <Text style={styles.featureTitle}>On-Device Privacy</Text>
                      <Text style={styles.featureDesc}>
                        Camera preview stays entirely local on your device. Zero cloud uploads.
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Subtle Advisory Banner */}
                <View style={styles.advisoryPill}>
                  <Text style={styles.advisoryText}>
                    ⚠️ {t.safety}
                  </Text>
                </View>

                {error ? (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorBoxText}>{error}</Text>
                  </View>
                ) : null}
              </ScrollView>

              {/* Bottom Sticky Action Buttons */}
              <View style={styles.onboardingFooter}>
                <GlassButton
                  label={t.getStarted}
                  onPress={() => setScreen('home')}
                  variant="primary"
                />
                <GlassButton
                  label={cameraEnabled ? '✓ Camera Enabled' : t.enableCamera}
                  onPress={() => void enableCamera()}
                  variant="secondary"
                  small
                />
              </View>
            </View>
          )}

          {/* =========================================================================
              SCREEN 2: HOME & BOTTOM-SHEET SEARCH (Apple Maps Style)
             ========================================================================= */}
          {screen === 'home' && (
            <View style={styles.fill}>
              {/* Top Navigation Bar */}
              <View style={styles.topNavBar}>
                <View style={styles.brandGroup}>
                  <Text style={styles.navBrandText}>{t.title}</Text>
                  <View style={styles.statusIndicatorPill}>
                    <View style={styles.statusDotGreen} />
                    <Text style={styles.statusIndicatorText}>GPS Ready</Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => setScreen('settings')}
                  style={styles.settingsCircleBtn}
                  accessibilityLabel={t.settings}
                  hitSlop={8}
                >
                  <Text style={styles.settingsGearIcon}>⚙️</Text>
                </Pressable>
              </View>

              {/* Viewport Backdrop: AR Camera vs 3D Spatial Vector Map */}
              <View style={styles.mapViewport}>
                {viewMode === 'camera' ? (
                  <ARCameraView
                    currentLocation={currentLocation}
                    destination={selected ? { displayName: selected.displayName, location: selected.location } : null}
                    route={route}
                    instruction={selected ? `Head toward ${selected.displayName}` : 'Select a destination to begin guidance'}
                    heading={heading}
                    accuracy={accuracy}
                    remainingMeters={currentLocation && selected ? distanceMeters(currentLocation, selected.location) : 450}
                    cameraPermission={cameraPermission}
                    onRequestPermission={enableCamera}
                    onToggleViewMode={toggleViewMode}
                    viewMode={viewMode}
                  />
                ) : (
                  <SpatialMapCanvas
                    currentLocation={currentLocation}
                    destination={selected ? { displayName: selected.displayName, location: selected.location } : null}
                    route={route}
                    heading={heading}
                    accuracy={accuracy}
                    isNavigating={false}
                    onToggleCamera={toggleViewMode}
                    cameraActive={false}
                  />
                )}
              </View>

              {/* Apple Maps Bottom Sheet */}
              <View style={styles.bottomSheet}>
                {/* Sheet Handle Grabber */}
                <View style={styles.sheetHandleContainer}>
                  <View style={styles.sheetHandle} />
                </View>

                {/* Floating Search Pill */}
                <GlassInput
                  value={query}
                  onChangeText={(val) => {
                    setQuery(val);
                    setSelected(null);
                  }}
                  placeholder={t.searchPlaceholder}
                  onSubmitEditing={() => void executeSearch(query)}
                  onMicPress={() => void startVoiceInput()}
                  isListening={isListening}
                />

                {/* Quick Category Chips */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.categoryChipsRow}
                >
                  {QUICK_CATEGORIES.map((cat) => (
                    <Pressable
                      key={cat.id}
                      onPress={() => {
                        setQuery(cat.query);
                        void executeSearch(cat.query);
                      }}
                      style={styles.categoryChip}
                    >
                      <Text style={styles.chipIcon}>{cat.icon}</Text>
                      <Text style={styles.chipLabel}>{cat.label}</Text>
                    </Pressable>
                  ))}
                </ScrollView>

                {statusMessage ? (
                  <View style={styles.statusInfoRow}>
                    <Text style={styles.statusInfoText}>ℹ️ {statusMessage}</Text>
                  </View>
                ) : null}

                {error ? (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorBoxText}>{error}</Text>
                  </View>
                ) : null}

                {/* Candidate Search Results List */}
                {candidates.length > 0 && (
                  <ScrollView style={styles.resultsList} showsVerticalScrollIndicator={false}>
                    <Text style={styles.resultsSectionHeader}>{t.selectDestination}</Text>
                    {candidates.map((candidate) => {
                      const isSelected = selected?.providerPlaceId === candidate.providerPlaceId;
                      return (
                        <Pressable
                          key={candidate.providerPlaceId}
                          onPress={() => setSelected(candidate)}
                          style={[
                            styles.resultCell,
                            isSelected && styles.resultCellActive,
                          ]}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: isSelected }}
                        >
                          <View style={[styles.pinBadge, isSelected && styles.pinBadgeActive]}>
                            <Text style={styles.pinIcon}>{isSelected ? '✓' : '📍'}</Text>
                          </View>
                          <View style={styles.resultDetails}>
                            <Text style={[styles.resultTitle, isSelected && styles.resultTitleActive]}>
                              {candidate.displayName}
                            </Text>
                            <Text style={styles.resultAddress}>{candidate.formattedAddress}</Text>
                          </View>
                          <Text style={styles.chevronIcon}>›</Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                )}

                {/* Start Navigation CTA */}
                {selected && (
                  <View style={styles.sheetActionContainer}>
                    <GlassButton
                      label={`${t.start} ➔`}
                      onPress={() => void startNavigation()}
                      disabled={isBusy}
                      variant="primary"
                    />
                  </View>
                )}
              </View>
            </View>
          )}

          {/* =========================================================================
              SCREEN 3: 3D NAVIGATION HUD (Hero Apple Maps Turn-by-Turn)
             ========================================================================= */}
          {screen === 'navigation' && route && session && selected && (
            <View style={styles.fill}>
              {/* Active Navigation Viewport: AR Camera vs 3D Spatial Vector Map */}
              <View style={StyleSheet.absoluteFill}>
                {viewMode === 'camera' ? (
                  <ARCameraView
                    currentLocation={currentLocation}
                    destination={{ displayName: selected.displayName, location: selected.location }}
                    route={route}
                    instruction={instruction}
                    heading={heading}
                    accuracy={accuracy}
                    remainingMeters={remainingMeters}
                    cameraPermission={cameraPermission}
                    onRequestPermission={enableCamera}
                    onToggleViewMode={toggleViewMode}
                    viewMode={viewMode}
                  />
                ) : (
                  <SpatialMapCanvas
                    currentLocation={currentLocation}
                    destination={{ displayName: selected.displayName, location: selected.location }}
                    route={route}
                    heading={heading}
                    accuracy={accuracy}
                    isNavigating={true}
                    onToggleCamera={toggleViewMode}
                    cameraActive={false}
                  />
                )}
              </View>

              {/* When in 3D Map mode: Show Turn Banner and Compass HUD */}
              {viewMode === 'map' && (
                <>
                  <View style={styles.topTurnHeader}>
                    <View style={styles.turnCard}>
                      <View style={styles.turnBadge}>
                        <Text style={styles.turnBadgeArrow}>
                          {currentLocation && heading !== null
                            ? bearingArrow(
                                relativeBearingDegrees(
                                  bearingDegrees(currentLocation, selected.location),
                                  heading,
                                ),
                              )
                            : '↑'}
                        </Text>
                      </View>

                      <View style={styles.turnTextCol}>
                        <Text style={styles.turnDistanceHeader}>
                          {remainingMeters === null ? '—' : formatDistance(remainingMeters)}
                        </Text>
                        <Text style={styles.turnInstructionHeader} numberOfLines={2}>
                          {session.state === 'paused' ? t.paused : instruction}
                        </Text>
                        <Text style={styles.turnLandmarkAnchor} numberOfLines={1}>
                          Destination: {selected.displayName}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.compassCenterStage}>
                    <CompassArrow
                      arrow={
                        currentLocation && heading !== null
                          ? bearingArrow(
                              relativeBearingDegrees(
                                bearingDegrees(currentLocation, selected.location),
                                heading,
                              ),
                            )
                          : '↑'
                      }
                      paused={session.state === 'paused'}
                      subtext={accuracy !== null ? `±${Math.round(accuracy)}m` : undefined}
                      size={130}
                    />
                  </View>
                </>
              )}

              {/* BOTTOM: Floating Route Statistics & Action Bar */}
              <View style={styles.bottomNavSheet}>
                {near && (
                  <View style={styles.nearArrivalAlert}>
                    <Text style={styles.nearArrivalText}>🎯 {t.near}</Text>
                  </View>
                )}

                {/* Primary Stats Row: Remaining Distance & Estimated Time */}
                <View style={styles.statsSummaryRow}>
                  <View>
                    <Text style={styles.statDistanceNumber}>
                      {remainingMeters === null ? '—' : formatDistance(remainingMeters)}
                    </Text>
                    <Text style={styles.statLabel}>Distance Remaining</Text>
                  </View>

                  <View style={styles.accuracyTag}>
                    <View style={styles.statusDotGreen} />
                    <Text style={styles.accuracyTagText}>
                      {accuracy !== null ? `GPS ±${Math.round(accuracy)}m` : 'GPS Live'}
                    </Text>
                  </View>
                </View>

                {/* Action Buttons Row */}
                <View style={styles.navControlsRow}>
                  <View style={styles.flex1}>
                    <GlassButton
                      label={t.repeat}
                      onPress={() => say(instruction || route.warning)}
                      disabled={isSpeaking || session.state === 'paused'}
                      icon="🔊"
                      variant="secondary"
                      small
                    />
                  </View>

                  <View style={styles.flex1}>
                    <GlassButton
                      label={session.state === 'active' ? t.pause : t.resume}
                      onPress={() => void pauseOrResume()}
                      icon={session.state === 'active' ? '⏸️' : '▶️'}
                      variant="secondary"
                      small
                    />
                  </View>

                  <View style={styles.flex1}>
                    <GlassButton
                      label={t.end}
                      onPress={endNavigation}
                      variant="danger"
                      small
                    />
                  </View>
                </View>

                {/* Big Arrival Confirmation when in proximity */}
                <GlassButton
                  label={t.confirmArrival}
                  onPress={() => void confirmArrival()}
                  disabled={!near}
                  variant={near ? 'success' : 'secondary'}
                />
              </View>
            </View>
          )}

          {/* =========================================================================
              SCREEN 4: ARRIVAL CELEBRATION
             ========================================================================= */}
          {screen === 'arrival' && (
            <View style={styles.arrivalWrapper}>
              <PulseRing color={theme.colors.success} size={160}>
                <View style={styles.arrivalBadge}>
                  <Text style={styles.arrivalBadgeCheck}>✓</Text>
                </View>
              </PulseRing>

              <View style={styles.arrivalCard}>
                <Text style={styles.arrivalTitle}>{t.arrivedTitle}</Text>
                <Text style={styles.arrivalSub}>{t.arrivedSub}</Text>
                <Text style={styles.arrivalHint}>{t.arrivalHint}</Text>
              </View>

              <View style={styles.arrivalActionBtn}>
                <GlassButton
                  label={t.continue}
                  onPress={() => {
                    setCandidates([]);
                    setQuery('');
                    setScreen('home');
                  }}
                  variant="primary"
                />
              </View>
            </View>
          )}

          {/* =========================================================================
              SCREEN 5: SETTINGS (Apple iOS Grouped Table Style)
             ========================================================================= */}
          {screen === 'settings' && (
            <View style={styles.fill}>
              <View style={styles.settingsHeader}>
                <Text style={styles.settingsTitle}>{t.settings}</Text>
                <Pressable
                  onPress={() => setScreen('home')}
                  style={styles.settingsDoneBtn}
                >
                  <Text style={styles.settingsDoneText}>{t.back}</Text>
                </Pressable>
              </View>

              <ScrollView contentContainerStyle={styles.settingsScroll} showsVerticalScrollIndicator={false}>
                {/* Group 1: Language */}
                <View style={styles.settingsGroup}>
                  <Text style={styles.groupHeaderTitle}>LANGUAGE</Text>
                  <View style={styles.groupedCard}>
                    <View style={styles.segmentedRow}>
                      <Pressable
                        onPress={() => setLanguage('en')}
                        style={[
                          styles.segmentBtn,
                          language === 'en' && styles.segmentBtnActive,
                        ]}
                      >
                        <Text style={[styles.segmentText, language === 'en' && styles.segmentTextActive]}>
                          {t.enName}
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => setLanguage('hi')}
                        style={[
                          styles.segmentBtn,
                          language === 'hi' && styles.segmentBtnActive,
                        ]}
                      >
                        <Text style={[styles.segmentText, language === 'hi' && styles.segmentTextActive]}>
                          {t.hiName}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </View>

                {/* Group 2: Accessibility & Display */}
                <View style={styles.settingsGroup}>
                  <Text style={styles.groupHeaderTitle}>ACCESSIBILITY & SPEECH</Text>
                  <View style={styles.groupedCard}>
                    {/* Text Size Control */}
                    <View style={styles.tableRow}>
                      <Text style={styles.tableRowLabel}>{t.textSize}</Text>
                      <View style={styles.counterRow}>
                        <Pressable
                          onPress={() => setTextScale((v) => Math.max(0.9, v - 0.1))}
                          style={styles.counterBtn}
                          disabled={textScale <= 0.9}
                        >
                          <Text style={styles.counterBtnText}>A−</Text>
                        </Pressable>
                        <Text style={styles.counterValueText}>{Math.round(textScale * 100)}%</Text>
                        <Pressable
                          onPress={() => setTextScale((v) => Math.min(1.4, v + 0.1))}
                          style={styles.counterBtn}
                          disabled={textScale >= 1.4}
                        >
                          <Text style={styles.counterBtnText}>A+</Text>
                        </Pressable>
                      </View>
                    </View>

                    <View style={styles.tableDivider} />

                    {/* Speech Speed Control */}
                    <View style={styles.tableRow}>
                      <Text style={styles.tableRowLabel}>{t.speechSpeed}</Text>
                      <View style={styles.counterRow}>
                        <Pressable
                          onPress={() => setSpeechRate((v) => Math.max(0.6, v - 0.1))}
                          style={styles.counterBtn}
                          disabled={speechRate <= 0.6}
                        >
                          <Text style={styles.counterBtnText}>−</Text>
                        </Pressable>
                        <Text style={styles.counterValueText}>{speechRate.toFixed(1)}×</Text>
                        <Pressable
                          onPress={() => setSpeechRate((v) => Math.min(1.3, v + 0.1))}
                          style={styles.counterBtn}
                          disabled={speechRate >= 1.3}
                        >
                          <Text style={styles.counterBtnText}>+</Text>
                        </Pressable>
                      </View>
                    </View>

                    <View style={styles.tableDivider} />

                    {/* High Contrast Mode Switch */}
                    <View style={styles.tableRow}>
                      <Text style={styles.tableRowLabel}>{t.highContrast}</Text>
                      <Switch
                        value={highContrast}
                        onValueChange={setHighContrast}
                        trackColor={{ true: theme.colors.accent, false: 'rgba(255,255,255,0.15)' }}
                        thumbColor="#FFFFFF"
                      />
                    </View>
                  </View>
                </View>

                {/* Group 3: Privacy & Camera */}
                <View style={styles.settingsGroup}>
                  <Text style={styles.groupHeaderTitle}>CAMERA & SENSORS</Text>
                  <View style={styles.groupedCard}>
                    <View style={styles.tableRow}>
                      <View style={styles.tableRowTextCol}>
                        <Text style={styles.tableRowLabel}>{t.cameraPrivacy}</Text>
                        <Text style={styles.tableRowSub}>{t.cameraPrivacySub}</Text>
                      </View>
                      <Switch
                        value={cameraEnabled}
                        onValueChange={(enabled) => {
                          if (enabled) void enableCamera();
                          else setCameraEnabled(false);
                        }}
                        trackColor={{ true: theme.colors.accent, false: 'rgba(255,255,255,0.15)' }}
                        thumbColor="#FFFFFF"
                      />
                    </View>
                  </View>
                </View>
              </ScrollView>
            </View>
          )}

        </ScreenTransition>
      </SafeAreaView>

      {/* Loading Overlay */}
      {isBusy && (
        <View style={styles.loadingBackdrop}>
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={theme.colors.accent} />
            <Text style={styles.loadingText}>{t.loading}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#08090d',
  },
  safe: {
    flex: 1,
  },
  fill: {
    flex: 1,
  },
  flex1: {
    flex: 1,
  },

  /* Onboarding */
  onboardingContainer: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 24,
  },
  onboardingScroll: {
    paddingBottom: 20,
  },
  onboardingHeader: {
    alignItems: 'center',
    marginVertical: 20,
  },
  appIconBadge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: 'rgba(10, 132, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(10, 132, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  appIconGlyph: {
    fontSize: 32,
  },
  welcomeTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  welcomeSub: {
    color: 'rgba(255, 255, 255, 0.65)',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 16,
    lineHeight: 22,
  },
  featureList: {
    gap: 16,
    marginVertical: 18,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 18,
    padding: 16,
  },
  featureIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureIcon: {
    fontSize: 22,
  },
  featureTextCol: {
    flex: 1,
  },
  featureTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  featureDesc: {
    color: 'rgba(255, 255, 255, 0.60)',
    fontSize: 13,
    lineHeight: 18,
  },
  advisoryPill: {
    backgroundColor: 'rgba(255, 159, 10, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 159, 10, 0.30)',
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
  },
  advisoryText: {
    color: '#FFB340',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
  },
  onboardingFooter: {
    gap: 10,
    paddingTop: 10,
  },

  /* Top Nav Bar (Home Screen) */
  topNavBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    zIndex: 10,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  navBrandText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  statusIndicatorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusDotGreen: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#30D158',
  },
  statusIndicatorText: {
    color: 'rgba(255, 255, 255, 0.70)',
    fontSize: 11,
    fontWeight: '600',
  },
  settingsCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsGearIcon: {
    fontSize: 16,
  },

  /* Viewport (Camera or Corridor View) */
  mapViewport: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  emptyViewportBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#0a0d16',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  viewportIcon: {
    fontSize: 48,
    opacity: 0.35,
  },
  viewportHint: {
    color: 'rgba(255, 255, 255, 0.30)',
    fontSize: 13,
    fontWeight: '600',
  },

  /* Apple Bottom Sheet */
  bottomSheet: {
    backgroundColor: 'rgba(16, 20, 32, 0.94)',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
    elevation: 16,
    maxHeight: '65%',
  },
  sheetHandleContainer: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  sheetHandle: {
    width: 38,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  categoryChipsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
  },
  chipIcon: {
    fontSize: 14,
  },
  chipLabel: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  statusInfoRow: {
    paddingHorizontal: 4,
  },
  statusInfoText: {
    color: '#0A84FF',
    fontSize: 12,
    fontWeight: '600',
  },
  errorBox: {
    backgroundColor: 'rgba(255, 69, 58, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 69, 58, 0.35)',
    borderRadius: 12,
    padding: 10,
  },
  errorBoxText: {
    color: '#FF6961',
    fontSize: 13,
    fontWeight: '600',
  },
  resultsList: {
    maxHeight: 180,
  },
  resultsSectionHeader: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 6,
    marginTop: 4,
  },
  resultCell: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'transparent',
    marginBottom: 6,
    gap: 12,
  },
  resultCellActive: {
    backgroundColor: 'rgba(10, 132, 255, 0.15)',
    borderColor: 'rgba(10, 132, 255, 0.45)',
  },
  pinBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinBadgeActive: {
    backgroundColor: '#0A84FF',
  },
  pinIcon: {
    fontSize: 15,
  },
  resultDetails: {
    flex: 1,
  },
  resultTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  resultTitleActive: {
    color: '#0A84FF',
  },
  resultAddress: {
    color: 'rgba(255, 255, 255, 0.55)',
    fontSize: 12,
    marginTop: 1,
  },
  chevronIcon: {
    color: 'rgba(255, 255, 255, 0.35)',
    fontSize: 20,
    fontWeight: '600',
  },
  sheetActionContainer: {
    paddingTop: 6,
  },

  /* Navigation HUD Screen */
  topTurnHeader: {
    position: 'absolute',
    top: 12,
    left: 14,
    right: 14,
    zIndex: 20,
  },
  turnCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(18, 32, 24, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(48, 209, 88, 0.35)',
    borderRadius: 22,
    padding: 14,
    gap: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.50,
    shadowRadius: 20,
    elevation: 10,
  },
  turnBadge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#30D158',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#30D158',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.40,
    shadowRadius: 10,
  },
  turnBadgeArrow: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
  },
  turnTextCol: {
    flex: 1,
  },
  turnDistanceHeader: {
    color: '#30D158',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  turnInstructionHeader: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 22,
    marginTop: 2,
  },
  turnLandmarkAnchor: {
    color: 'rgba(255, 255, 255, 0.55)',
    fontSize: 12,
    marginTop: 2,
  },
  compassCenterStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  bottomNavSheet: {
    backgroundColor: 'rgba(14, 18, 30, 0.95)',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 24,
    gap: 12,
    zIndex: 20,
  },
  nearArrivalAlert: {
    backgroundColor: 'rgba(48, 209, 88, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(48, 209, 88, 0.45)',
    borderRadius: 12,
    padding: 10,
  },
  nearArrivalText: {
    color: '#30D158',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  statsSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statDistanceNumber: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  statLabel: {
    color: 'rgba(255, 255, 255, 0.50)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: -2,
  },
  accuracyTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  accuracyTagText: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 12,
    fontWeight: '600',
  },
  navControlsRow: {
    flexDirection: 'row',
    gap: 8,
  },

  /* Arrival Celebration */
  arrivalWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 24,
  },
  arrivalBadge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#30D158',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#30D158',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
  },
  arrivalBadgeCheck: {
    color: '#FFFFFF',
    fontSize: 40,
    fontWeight: '900',
  },
  arrivalCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 22,
    padding: 24,
    width: '100%',
    alignItems: 'center',
  },
  arrivalTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  arrivalSub: {
    color: '#30D158',
    fontSize: 15,
    fontWeight: '700',
    marginTop: 4,
    textAlign: 'center',
  },
  arrivalHint: {
    color: 'rgba(255, 255, 255, 0.60)',
    fontSize: 13,
    marginTop: 10,
    textAlign: 'center',
    lineHeight: 18,
  },
  arrivalActionBtn: {
    width: '100%',
  },

  /* Settings Screen */
  settingsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  settingsTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  settingsDoneBtn: {
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  settingsDoneText: {
    color: '#0A84FF',
    fontSize: 16,
    fontWeight: '700',
  },
  settingsScroll: {
    padding: 20,
    gap: 22,
  },
  settingsGroup: {
    gap: 8,
  },
  groupHeaderTitle: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginLeft: 4,
  },
  groupedCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    borderRadius: 18,
    overflow: 'hidden',
    padding: 14,
  },
  segmentedRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    padding: 3,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#0A84FF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  segmentText: {
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: 14,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  tableRowTextCol: {
    flex: 1,
    marginRight: 12,
  },
  tableRowLabel: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  tableRowSub: {
    color: 'rgba(255, 255, 255, 0.50)',
    fontSize: 12,
    marginTop: 2,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  counterBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  counterValueText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    minWidth: 44,
    textAlign: 'center',
  },
  tableDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 12,
  },

  /* Loading Modal */
  loadingBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  loadingCard: {
    backgroundColor: 'rgba(20, 26, 40, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
