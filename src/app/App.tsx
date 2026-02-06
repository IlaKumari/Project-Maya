import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

// Import screens
import { WelcomeScreen } from './components/screens/WelcomeScreen';
import { LoginScreen } from './components/screens/LoginScreen';
import { SignUpScreen } from './components/screens/SignUpScreen';
import { PrivacySetupScreen } from './components/screens/PrivacySetupScreen';
import { MLFitModelScreen } from './components/screens/MLFitModelScreen';
import { ScanPreparationScreen } from './components/screens/ScanPreparationScreen';
import { CameraScanScreen } from './components/screens/CameraScanScreen';
import { ProcessingScreen } from './components/screens/ProcessingScreen';
import { MeasurementSummaryScreen } from './components/screens/MeasurementSummaryScreen';
import { AvatarPreviewScreen } from './components/screens/AvatarPreviewScreen';
import { BrandSelectionScreen } from './components/screens/BrandSelectionScreen';
import { ProductSelectionScreen } from './components/screens/ProductSelectionScreen';
import { SizeRecommendationScreen } from './components/screens/SizeRecommendationScreen';
import { PurchaseGuideScreen } from './components/screens/PurchaseGuideScreen';
import { FitVisualizationScreen } from './components/screens/FitVisualizationScreen';
import { SimilarItemsScreen } from './components/screens/SimilarItemsScreen';
import { SaveProfileScreen } from './components/screens/SaveProfileScreen';
import { NoMeasurementsScreen } from './components/screens/NoMeasurementsScreen';

// Import types
import { UserMeasurements, Brand, Product, calculateSizeRecommendation } from './data/mockData';

type BodyType = 'slim' | 'regular' | 'athletic' | 'curvy';

interface MLInputs {
  height: number;
  weight: number;
  gender: 'male' | 'female' | 'other';
  bodyType: BodyType;
}

// User Profile Type
interface UserProfile {
  id?: number;
  email: string;
  password: string;
  name: string;
  measurements?: UserMeasurements;
}

type Screen =
  | 'welcome'
  | 'login'
  | 'signup'
  | 'privacy-setup'
  | 'ml-fit'
  | 'scan-prep'
  | 'camera-scan'
  | 'processing'
  | 'measurements'
  | 'avatar'
  | 'brands'
  | 'products'
  | 'recommendation'
  | 'purchase-guide'
  | 'fit-visualization'
  | 'similar-items'
  | 'save-profile';

export default function App() {

  // Error boundary to surface runtime errors to the UI (helps debug blank pages)
  class ErrorBoundary extends React.Component<any, { error: any; info: any }> {
    constructor(props: any) {
      super(props);
      this.state = { error: null, info: null };
    }
    componentDidCatch(error: any, info: any) {
      this.setState({ error, info });
      // Also log to console
      // eslint-disable-next-line no-console
      console.error('ErrorBoundary caught:', error, info);
    }
    render() {
      if (this.state.error) {
        return (
          <div className="p-6 text-white">
            <h2 className="text-lg font-bold mb-2">An error occurred</h2>
            <pre className="text-xs whitespace-pre-wrap bg-black/60 p-3 rounded">{String(this.state.error)}</pre>
            <details className="mt-2 text-xs text-white/80">
              <summary>Stack / info</summary>
              <pre className="text-xs whitespace-pre-wrap bg-black/60 p-3 rounded">{String(this.state.info?.componentStack)}</pre>
            </details>
          </div>
        );
      }
      return this.props.children;
    }
  }
  const [currentScreen, setCurrentScreen] = useState<Screen>('welcome');
  const [userMeasurements, setUserMeasurements] = useState<UserMeasurements | null>(null);
  const [mlEstimate, setMlEstimate] = useState<UserMeasurements | null>(null);
  const [mlConfidence, setMlConfidence] = useState<number>(90);
  const [mlWarnings, setMlWarnings] = useState<string[]>([]);
  const [mlInputs, setMlInputs] = useState<MLInputs | null>(null);
  const [useMlAsBaseline, setUseMlAsBaseline] = useState<boolean>(true);
  const getMlStorageKey = (email: string) => `maya_ml_inputs_${email.toLowerCase()}`;
  const API_BASE = (import.meta as any).env?.VITE_API_BASE || 'http://localhost:8000';
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [loginError, setLoginError] = useState<string>('');
  const [signupError, setSignupError] = useState<string>('');
  const [privacyAccepted, setPrivacyAccepted] = useState<boolean>(false);
  const [lastConfirmedSize, setLastConfirmedSize] = useState<string | null>(null);

  // Simulated user database (in real app, this would be backend)
  const [userDatabase, setUserDatabase] = useState<UserProfile[]>([
    {
      email: 'demo@fitapp.com',
      password: 'demo123',
      name: 'Demo User',
      measurements: {
        height: 175,
        chest: 95,
        waist: 85,
        hips: 95,
        inseam: 80,
        shoulders: 45,
        gender: 'male'
      }
    }
  ]);

  // Simulate body measurements from scan
  const generateMeasurements = (height: number, gender: 'male' | 'female' | 'other'): UserMeasurements => {
    const baseChest = gender === 'male' ? 95 : 90;
    const baseWaist = gender === 'male' ? 85 : 75;
    const baseHips = gender === 'male' ? 95 : 95;

    const heightFactor = (height - 170) / 10;

    return {
      height,
      chest: Math.round(baseChest + heightFactor * 2),
      waist: Math.round(baseWaist + heightFactor * 1.5),
      hips: Math.round(baseHips + heightFactor * 2),
      gender,
    };
  };

  const handleGetStarted = () => {
    if (currentUser) {
      setCurrentScreen('brands');
    } else {
      setCurrentScreen('privacy-setup');
    }
  };

  const handleSkip = () => {
    setCurrentScreen('brands');
  };

  const getDefaultWeight = (height: number, gender: 'male' | 'female' | 'other') => {
    let base = height < 160 ? 55 : height < 175 ? 65 : 75;
    if (gender === 'female') base -= 5;
    if (gender === 'male') base += 5;
    return Math.max(45, Math.min(110, base));
  };

  const computeMlEstimate = (inputs: MLInputs) => {
    const base = generateMeasurements(inputs.height, inputs.gender);

    const weightBaseline = inputs.gender === 'male' ? 75 : inputs.gender === 'female' ? 60 : 65;
    const weightFactor = (inputs.weight - weightBaseline) / 10;

    const bodyTypeAdjust = {
      slim: { chest: -2, waist: -3, hips: -1 },
      regular: { chest: 0, waist: 0, hips: 0 },
      athletic: { chest: 3, waist: -1, hips: 1 },
      curvy: { chest: 2, waist: 2, hips: 4 },
    };

    const adjust = bodyTypeAdjust[inputs.bodyType];
    const estimate: UserMeasurements = {
      ...base,
      chest: Math.round(base.chest + weightFactor * 1.6 + adjust.chest),
      waist: Math.round(base.waist + weightFactor * 1.3 + adjust.waist),
      hips: Math.round(base.hips + weightFactor * 1.5 + adjust.hips),
    };

    const warnings: string[] = [];
    if (inputs.height < 150 || inputs.height > 195) {
      warnings.push('Height outside typical range; ML accuracy may drop.');
    }
    if (inputs.weight < 45 || inputs.weight > 110) {
      warnings.push('Weight outside typical range; ML accuracy may drop.');
    }
    if (inputs.gender === 'other') {
      warnings.push('Using a unisex model; size confidence may vary.');
    }

    const variance = (Math.abs(estimate.chest - base.chest) + Math.abs(estimate.waist - base.waist) + Math.abs(estimate.hips - base.hips)) / 3;
    let confidence = 96 - variance * 2;
    if (warnings.length > 0) confidence -= warnings.length * 3;
    if (inputs.bodyType !== 'regular') confidence -= 2;
    confidence = Math.max(75, Math.min(96, Math.round(confidence)));

    return { estimate, confidence, warnings };
  };

  const handlePrivacySetup = (height: number, gender: 'male' | 'female' | 'other', privacyAcceptedFlag: boolean) => {
    setPrivacyAccepted(privacyAcceptedFlag);
    const inputs: MLInputs = {
      height,
      gender,
      weight: getDefaultWeight(height, gender),
      bodyType: 'regular',
    };
    const result = computeMlEstimate(inputs);
    setMlInputs(inputs);
    setMlEstimate(result.estimate);
    setMlConfidence(result.confidence);
    setMlWarnings(result.warnings);
    if (currentUser?.email) {
      localStorage.setItem(getMlStorageKey(currentUser.email), JSON.stringify(inputs));
    }
    setCurrentScreen('ml-fit');
  };

  const handleScanComplete = () => {
    setCurrentScreen('processing');
  };

  const handleProcessingComplete = async () => {
    const delay = new Promise((resolve) => setTimeout(resolve, 1500));

    let backendMeasurements: UserMeasurements | null = null;
    if (mlInputs) {
      try {
        const formData = new FormData();
        formData.append('height', String(mlInputs.height));
        formData.append('weight', String(mlInputs.weight));
        formData.append('gender', mlInputs.gender);
        if (currentUser?.id) {
          formData.append('user_id', String(currentUser.id));
        }
        if (privacyAccepted) {
          formData.append('privacy_accepted', 'true');
        }

        const response = await fetch(`${API_BASE}/scan`, {
          method: 'POST',
          body: formData,
        });

        if (response.ok) {
          const data = await response.json();
          if (data?.measurements) {
            backendMeasurements = data.measurements as UserMeasurements;
            if (typeof data?.last_confirmed_size === 'string') {
              setLastConfirmedSize(data.last_confirmed_size);
            }
          }
        }
      } catch {
        // fallback below
      }
    }

    await delay;

    if (backendMeasurements) {
      setUserMeasurements(backendMeasurements);
      setCurrentScreen('measurements');
      return;
    }

    if (mlInputs) {
      const result = computeMlEstimate(mlInputs);
      const refined = useMlAsBaseline && mlEstimate
        ? {
            ...mlEstimate,
            chest: Math.round((mlEstimate.chest + result.estimate.chest) / 2),
            waist: Math.round((mlEstimate.waist + result.estimate.waist) / 2),
            hips: Math.round((mlEstimate.hips + result.estimate.hips) / 2),
          }
        : result.estimate;
      setUserMeasurements(refined);
    }
    setCurrentScreen('measurements');
  };

  const handleMeasurementsConfirmed = (updatedMeasurements: UserMeasurements) => {
    setUserMeasurements(updatedMeasurements);
    setCurrentScreen('avatar');
  };

  const handleAvatarContinue = () => {
    setCurrentScreen('brands');
  };

  const handleBrandSelected = (brand: Brand) => {
    setSelectedBrand(brand);
    setCurrentScreen('products');
  };

  const handleProductSelected = (product: Product) => {
    setSelectedProduct(product);
    setCurrentScreen('recommendation');
  };

  const handleViewFit = () => {
    setCurrentScreen('fit-visualization');
  };

  const handleViewSimilar = () => {
    setCurrentScreen('similar-items');
  };

  const handleSaveProfile = () => {
    if (currentUser) {
      const updatedUser: UserProfile = {
        ...currentUser,
        measurements: userMeasurements || undefined
      };
      const updatedDatabase = userDatabase.map(user => user.email === currentUser.email ? updatedUser : user);
      setUserDatabase(updatedDatabase);
      setCurrentUser(updatedUser);
    }
    setCurrentScreen('save-profile');
  };

  const handleStartOver = () => {
    setCurrentScreen('welcome');
    setUserMeasurements(null);
    setSelectedBrand(null);
    setSelectedProduct(null);
    setMlEstimate(null);
    setMlInputs(null);
    setMlWarnings([]);
    setMlConfidence(90);
    setUseMlAsBaseline(true);
  };

  const handleLoginClick = () => {
    setLoginError('');
    setCurrentScreen('login');
  };

  const handleSignupClick = () => {
    setSignupError('');
    setCurrentScreen('signup');
  };

  const handleLoginSubmit = (email: string, password: string) => {
    (async () => {
      try {
        const response = await fetch(`${API_BASE}/users/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });

        if (response.ok) {
          const data = await response.json();
          const user: UserProfile = {
            id: data.user_id,
            email,
            password,
            name: data.name || 'User',
            measurements: data.measurements || undefined,
          };
          setCurrentUser(user);
          setLoginError('');
          if (typeof data?.last_confirmed_size === 'string') {
            setLastConfirmedSize(data.last_confirmed_size);
          }
          if (user.measurements) {
            setUserMeasurements(user.measurements);
          }
          setCurrentScreen('brands');
          return;
        }
      } catch {
        // fallback below
      }

      const user = userDatabase.find(u => u.email === email && u.password === password);
      if (user) {
        setCurrentUser(user);
        setLoginError('');
        const storedMl = localStorage.getItem(getMlStorageKey(user.email));
        if (storedMl) {
          try {
            const parsed = JSON.parse(storedMl) as MLInputs;
            if (parsed?.height && parsed?.weight && parsed?.gender && parsed?.bodyType) {
              setMlInputs(parsed);
              const result = computeMlEstimate(parsed);
              setMlEstimate(result.estimate);
              setMlConfidence(result.confidence);
              setMlWarnings(result.warnings);
            }
          } catch {
            // Ignore malformed storage
          }
        }
        if (user.measurements) {
          setUserMeasurements(user.measurements);
        }
        setCurrentScreen('brands');
      } else {
        setLoginError('Invalid email or password. Try the demo account.');
      }
    })();
  };

  const handleSignUpSubmit = (email: string, password: string, name: string) => {
    (async () => {
      try {
        const response = await fetch(`${API_BASE}/users/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, name }),
        });

        if (response.ok) {
          const data = await response.json();
          const newUser: UserProfile = { id: data.user_id, email, password, name };
          setCurrentUser(newUser);
          setSignupError('');
          setCurrentScreen('privacy-setup');
          return;
        }
      } catch {
        // fallback below
      }

      const existingUser = userDatabase.find(u => u.email === email);

      if (existingUser) {
        setSignupError('An account with this email already exists. Please login instead.');
      } else {
        const newUser: UserProfile = {
          email,
          password,
          name
        };

        setUserDatabase([...userDatabase, newUser]);
        setCurrentUser(newUser);
        setSignupError('');
        setCurrentScreen('privacy-setup');
      }
    })();
  };

  const handleContinueShopping = () => {
    setCurrentScreen('brands');
    setSelectedProduct(null);
  };

  const goBack = (screen: Screen) => setCurrentScreen(screen);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-background">
      <div className="max-w-md mx-auto h-full bg-background shadow-xl overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentScreen}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="h-full overflow-auto"
          >
            <ErrorBoundary>
              {currentScreen === 'welcome' && (
                <WelcomeScreen
                  onGetStarted={handleGetStarted}
                  onSkip={handleSkip}
                  onLogin={handleLoginClick}
                />
              )}

              {currentScreen === 'login' && (
                <LoginScreen
                  onContinue={handleLoginSubmit}
                  onSignUp={handleSignupClick}
                  onBack={() => goBack('welcome')}
                  error={loginError}
                />
              )}

              {currentScreen === 'signup' && (
                <SignUpScreen
                  onContinue={handleSignUpSubmit}
                  onBack={() => goBack('login')}
                  error={signupError}
                />
              )}

              {currentScreen === 'privacy-setup' && (
                <PrivacySetupScreen
                  onContinue={handlePrivacySetup}
                  onBack={() => goBack('welcome')}
                />
              )}

              {currentScreen === 'ml-fit' && mlEstimate && mlInputs && (
                <MLFitModelScreen
                  inputs={mlInputs}
                  measurements={mlEstimate}
                  confidence={mlConfidence}
                  warnings={mlWarnings}
                  useMlAsBaseline={useMlAsBaseline}
                  onToggleBaseline={(value) => setUseMlAsBaseline(value)}
                  onInputsChange={(partial) => {
                    setMlInputs(prev => {
                      if (!prev) return prev;
                      const next = { ...prev, ...partial };
                      const result = computeMlEstimate(next);
                      setMlEstimate(result.estimate);
                      setMlConfidence(result.confidence);
                      setMlWarnings(result.warnings);
                      if (currentUser?.email) {
                        localStorage.setItem(getMlStorageKey(currentUser.email), JSON.stringify(next));
                      }
                      return next;
                    });
                  }}
                  onUseEstimate={() => {
                    setUserMeasurements(mlEstimate);
                    if (currentUser?.id) {
                      fetch(`${API_BASE}/scan`, {
                        method: 'POST',
                        body: (() => {
                          const formData = new FormData();
                          formData.append('height', String(mlInputs.height));
                          formData.append('weight', String(mlInputs.weight));
                          formData.append('gender', mlInputs.gender);
                          formData.append('user_id', String(currentUser.id));
                          if (privacyAccepted) formData.append('privacy_accepted', 'true');
                          return formData;
                        })(),
                      }).catch(() => {});
                    }
                    setCurrentScreen('avatar');
                  }}
                  onContinueScan={() => setCurrentScreen('scan-prep')}
                  onBack={() => goBack('privacy-setup')}
                />
              )}

              {currentScreen === 'scan-prep' && (
                <ScanPreparationScreen
                  onReady={() => setCurrentScreen('camera-scan')}
                  onBack={() => goBack('privacy-setup')}
                />
              )}

              {currentScreen === 'camera-scan' && (
                <CameraScanScreen
                  onComplete={handleScanComplete}
                  onBack={() => goBack('scan-prep')}
                />
              )}

              {currentScreen === 'processing' && (
                <ProcessingScreen
                  onComplete={handleProcessingComplete}
                  onBack={() => goBack('camera-scan')}
                />
              )}

              {currentScreen === 'measurements' && userMeasurements && (
                <MeasurementSummaryScreen
                  measurements={userMeasurements}
                  onContinue={handleMeasurementsConfirmed}
                  onBack={() => goBack('camera-scan')}
                />
              )}

              {currentScreen === 'avatar' && userMeasurements && (
                <AvatarPreviewScreen
                  measurements={userMeasurements}
                  onContinue={handleAvatarContinue}
                  onBack={() => goBack('measurements')}
                />
              )}

              {currentScreen === 'brands' && (
                <BrandSelectionScreen
                  onSelectBrand={handleBrandSelected}
                  onBack={() => goBack('welcome')}
                />
              )}

              {currentScreen === 'products' && selectedBrand && userMeasurements && (
                <ProductSelectionScreen
                  brand={selectedBrand}
                  userMeasurements={userMeasurements}
                  onSelectProduct={handleProductSelected}
                  onBack={() => goBack('brands')}
                />
              )}

              {currentScreen === 'recommendation' && selectedProduct && userMeasurements && (
                <SizeRecommendationScreen
                  product={selectedProduct}
                  userMeasurements={userMeasurements}
                  onViewFit={handleViewFit}
                  onViewSimilar={handleViewSimilar}
                  onBuyNow={async () => {
                    const confirmedSize = lastConfirmedSize ?? calculateSizeRecommendation(userMeasurements, selectedProduct).recommendedSize;
                    if (currentUser?.id) {
                      try {
                        await fetch(`${API_BASE}/size/confirm`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            user_id: currentUser.id,
                            size: confirmedSize,
                            product_id: selectedProduct.id,
                            brand: selectedProduct.brand,
                            category: selectedProduct.category,
                          }),
                        });
                      } catch {
                        // ignore
                      }
                    }
                    setLastConfirmedSize(confirmedSize);
                    setCurrentScreen('purchase-guide');
                  }}
                  onBack={() => goBack('products')}
                />
              )}

              {currentScreen === 'recommendation' && selectedProduct && !userMeasurements && (
                <NoMeasurementsScreen
                  onGetMeasured={() => setCurrentScreen('privacy-setup')}
                  onBack={() => goBack('products')}
                />
              )}

              {currentScreen === 'purchase-guide' && selectedProduct && userMeasurements && (
                <PurchaseGuideScreen
                  product={selectedProduct}
                  recommendedSize={calculateSizeRecommendation(userMeasurements, selectedProduct).recommendedSize}
                  onBuyNow={handleContinueShopping}
                  onBack={() => goBack('recommendation')}
                />
              )}

              {currentScreen === 'fit-visualization' && selectedProduct && userMeasurements && (
                <FitVisualizationScreen
                  product={selectedProduct}
                  userMeasurements={userMeasurements}
                  onContinue={handleViewSimilar}
                  onBack={() => goBack('recommendation')}
                />
              )}

              {currentScreen === 'similar-items' && selectedProduct && userMeasurements && (
                <SimilarItemsScreen
                  currentProduct={selectedProduct}
                  userMeasurements={userMeasurements}
                  onSelectProduct={handleProductSelected}
                  onSaveAndExit={handleSaveProfile}
                  onBack={() => goBack('recommendation')}
                />
              )}

              {currentScreen === 'save-profile' && (
                <SaveProfileScreen
                  onBuyNow={handleContinueShopping}
                  onStartOver={handleStartOver}
                />
              )}
            </ErrorBoundary>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
