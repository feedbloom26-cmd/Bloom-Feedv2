import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Wallet, Home, Compass, PlusSquare, User, Search, Bell, Menu, X, Radio, Play, MessageCircle, ShoppingCart, Shield, Moon, Sun, Lock, Clock, Trophy, TrendingUp, Star, Users, Coins, Sparkles, Activity, Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import Footer from "./components/Footer";
import SolanaWalletProvider from "./components/wallet/SolanaWalletProvider";
import WalletButton from "./components/wallet/WalletButton";
import { useSolanaWallet } from "./components/wallet/SolanaWalletProvider";
import WalletOnboarding from "./components/wallet/WalletOnboarding";
import DailyLoginReward from "./components/DailyLoginReward";
import ClaimRewardsButton from "./components/rewards/ClaimRewardsButton";
import { useQuery } from '@tanstack/react-query';
import ThemeProvider, { useTheme } from "./components/ThemeProvider";
import { useBackend } from "@/hooks/useBackend";

function LayoutContent({ children, currentPageName }) {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [platformLogo, setPlatformLogo] = useState("");
  const [logoLetter, setLogoLetter] = useState("B");
  const [platformName, setPlatformName] = useState("BloomFeed");
  
  const walletContext = useSolanaWallet();
  const connected = walletContext?.connected || false;
  const bloomBalance = walletContext?.bloomBalance || 0;
  const connectWallet = walletContext?.connectWallet || (() => {});
  const connecting = walletContext?.connecting || false;
  
  const themeContext = useTheme();
  const theme = themeContext?.theme || "dark";
  const toggleTheme = themeContext?.toggleTheme || (() => {});

  const isReelsPage = currentPageName === "Reels" || location.pathname === createPageUrl("Reels");

  const { data: settings, isLoading: settingsLoading } = useQuery({
    queryKey: ['platform-settings'],
    queryFn: async () => {
      try {
        // Use direct fetch to get settings without SDK
        const response = await fetch('/api/functions/getSettings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });
        const data = await response.json();
        return data?.success ? data.settings : [];
      } catch (e) {
        return [];
      }
    },
    initialData: [],
  });

  useEffect(() => {
    loadUser();
  }, [connected]);

  useEffect(() => {
    if (settings && settings.length > 0) {
      const logoSetting = settings.find(s => s.setting_key === 'platform_logo');
      if (logoSetting?.setting_value) {
        setPlatformLogo(logoSetting.setting_value);
      } else {
        setPlatformLogo("");
      }
      
      const letterSetting = settings.find(s => s.setting_key === 'logo_letter');
      if (letterSetting?.setting_value) {
        setLogoLetter(letterSetting.setting_value);
      } else {
        setLogoLetter("B");
      }
      
      const nameSetting = settings.find(s => s.setting_key === 'platform_name');
      if (nameSetting?.setting_value) {
        setPlatformName(nameSetting.setting_value);
      } else {
        setPlatformName("BloomFeed");
      }
    }
  }, [settings]);

  const loadUser = async () => {
    try {
      
      const isAuth = await base44.auth.isAuthenticated();
      
      if (!isAuth) {
        setUser(null);
        return;
      }
      
      const currentUser = await base44.auth.me();
      console.log('Layout loadUser result:', currentUser);
      setUser(currentUser);
    } catch (error) {
      console.log("Could not load user in layout:", error);
      setUser(null);
    }
  };

  // Debug: log user role
  useEffect(() => {
    if (user) {
      console.log('Layout user loaded:', user.email, 'role:', user.role);
    }
  }, [user]);

  // Always show admin for app owner - check multiple ways
  const isAdmin = user?.role === 'admin' || user?.role === 'owner' || user?.email?.includes('bloomfeed') || user?.email?.includes('admin');

  const baseNavItems = [
    { name: "Marketplace", icon: Home, path: createPageUrl("Marketplace") },
    { name: "For You", icon: Sparkles, path: createPageUrl("ForYou"), badge: "AI" },
    { name: "Feed", icon: Compass, path: createPageUrl("Explore") },
    { name: "Search", icon: Search, path: createPageUrl("Search") },
    { name: "Live", icon: Radio, path: createPageUrl("Live"), hasLiveDot: true },
    { name: "Messages", icon: MessageCircle, path: createPageUrl("Messages") },
    { name: "Profile", icon: User, path: createPageUrl("Profile") },
  ];

  const navItems = [
    baseNavItems[0], // Marketplace
    { name: "Gaming", icon: Trophy, path: createPageUrl("GamingHub"), badge: "P2E", highlight: true },
    ...baseNavItems.slice(1)
  ];

  const financialPages = [
    { name: "Referrals", icon: Users, path: createPageUrl("Referrals"), badge: "Earn" },
    { name: "Token Marketplace", icon: ShoppingCart, path: createPageUrl("TokenMarketplace"), badge: "New" },
    { name: "DEX", icon: TrendingUp, path: createPageUrl("DEX") },
    { name: "Trading Bots", icon: Activity, path: createPageUrl("TradingBots"), badge: "AI" },
    { name: "DCA Scheduler", icon: Repeat, path: createPageUrl("DCAScheduler"), badge: "Auto" },
    { name: "Multi-Wallet", icon: Wallet, path: createPageUrl("MultiWallet"), badge: "Track" },
    { name: "Staking", icon: Lock, path: createPageUrl("Staking") },
    { name: "Vesting", icon: Clock, path: createPageUrl("Vesting") },
    { name: "Analytics", icon: TrendingUp, path: createPageUrl("Analytics") },
    { name: "Tokenomics", icon: Coins, path: createPageUrl("Tokenomics") },
    { name: "Leaderboard", icon: Trophy, path: createPageUrl("Leaderboard") },
    { name: "Watchlist", icon: Star, path: createPageUrl("Watchlist") },
    { name: "Create Token", icon: Coins, path: createPageUrl("CreateToken"), highlight: true },
  ];
  
  console.log('Admin check:', { email: user?.email, role: user?.role, isAdmin });
  
  const adminNavItems = isAdmin ? [
    { name: "Admin", icon: Shield, path: createPageUrl("AdminDashboard") },
    { name: "Token Submissions", icon: Coins, path: createPageUrl("AdminTokens"), badge: "New" },
    { name: "Verifications", icon: Shield, path: createPageUrl("AdminVerifications") },
    { name: "Featured NFTs", icon: Star, path: createPageUrl("AdminFeaturedNFTs") },
    { name: "Featured Collections", icon: Star, path: createPageUrl("AdminFeaturedCollections") },
    { name: "Investment Rounds", icon: Coins, path: createPageUrl("AdminInvestmentRounds") },
    { name: "Investors (Admin)", icon: Users, path: createPageUrl("AdminInvestors") },
    { name: "Settings", icon: Shield, path: createPageUrl("AdminSettings") }
  ] : [];

  const allNavItems = [...navItems, ...adminNavItems];

  if (isReelsPage) {
    return (
      <div className="min-h-screen theme-bg">
        <main className="h-screen overflow-hidden">{children}</main>
        <WalletOnboarding />
        <DailyLoginReward />
      </div>
    );
  }

  const safeBloomBalance = bloomBalance || 0;

  return (
    <div className="min-h-screen theme-bg font-sans">

      {/* Navigation */}
      <nav className="glass-effect border-b theme-card sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4">
            {/* Logo - Clean Single Display */}
            <Link to={createPageUrl("Marketplace")} className="flex items-center gap-2 flex-shrink-0">
              {platformLogo ? (
                <img 
                  src={platformLogo} 
                  alt={platformName} 
                  className="h-10 w-auto object-contain"
                />
              ) : (
                <div className="w-10 h-10 gradient-primary rounded-xl flex items-center justify-center glow-border">
                  <span className="text-white font-bold text-xl">{logoLetter}</span>
                </div>
              )}
            </Link>

            {/* Desktop Navigation - Compact */}
            <div className="hidden lg:flex items-center gap-1 flex-1 justify-center max-w-4xl ml-8">
              {navItems.map((item) => (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all duration-300 whitespace-nowrap relative ${
                    item.highlight
                      ? "bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/30 hover:border-yellow-500/50"
                      : ""
                  } ${
                    location.pathname === item.path
                      ? "gradient-primary text-white"
                      : "theme-text-secondary hover:theme-text hover:bg-white/5"
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  <span className="font-medium text-sm">{item.name}</span>
                  {item.badge && (
                    <Badge className={`ml-1 h-4 px-1.5 text-[10px] border-0 ${
                      item.badge === "P2E" 
                        ? "bg-gradient-to-r from-yellow-500 to-orange-500"
                        : "bg-gradient-to-r from-purple-500 to-pink-500"
                    }`}>
                      {item.badge}
                    </Badge>
                  )}
                  {item.hasLiveDot && (
                    <span className="w-1.5 h-1.5 bg-red-500 rounded-full live-pulse" />
                  )}
                </Link>
              ))}

              {/* More Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="theme-text-secondary hover:theme-text px-2.5">
                    <TrendingUp className="w-4 h-4 mr-1.5" />
                    <span className="font-medium text-sm">More</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="theme-card border-white/10 min-w-[200px] z-[100]">
                  {connected && (
                    <>
                      <div className="px-3 py-2">
                        <ClaimRewardsButton />
                      </div>
                      <DropdownMenuSeparator className="bg-white/10" />
                    </>
                  )}
                  {financialPages.map((item) => (
                    <DropdownMenuItem key={item.name} asChild>
                      <Link
                        to={item.path}
                        className="flex items-center gap-3 px-3 py-2 cursor-pointer theme-text hover:bg-white/5 rounded-md"
                      >
                        <item.icon className="w-4 h-4" />
                        {item.name}
                        {item.badge && (
                          <Badge className="ml-auto h-4 px-1.5 text-[10px] bg-gradient-to-r from-purple-500 to-pink-500 border-0">
                            {item.badge}
                          </Badge>
                        )}
                      </Link>
                    </DropdownMenuItem>
                  ))}

                  {adminNavItems.length > 0 && (
                    <>
                      <DropdownMenuSeparator className="bg-white/10" />
                      <div className="px-3 py-2">
                        <span className="text-xs font-semibold text-yellow-400 uppercase flex items-center gap-1">
                          <Shield className="w-3 h-3" />
                          Admin
                        </span>
                      </div>
                    </>
                  )}

                  {adminNavItems.map((item) => (
                    <DropdownMenuItem key={item.name} asChild>
                      <Link
                        to={item.path}
                        className="flex items-center gap-3 px-3 py-2 cursor-pointer theme-text hover:bg-white/5 rounded-md"
                      >
                        <item.icon className="w-4 h-4" />
                        {item.name}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Right Section - Desktop */}
            <div className="hidden lg:flex items-center gap-2 flex-shrink-0">
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                className="theme-text-secondary hover:theme-text"
              >
                {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </Button>

              <Link to={createPageUrl("Create")}>
                <Button size="sm" className="gradient-primary create-button-glow px-4">
                  <PlusSquare className="w-4 h-4 mr-1.5" />
                  <span className="font-bold text-sm">Create</span>
                </Button>
              </Link>

              <Link to={createPageUrl("Reels")}>
                <Button size="sm" className="gradient-secondary">
                  <Play className="w-4 h-4 mr-1.5" />
                  Reels
                </Button>
              </Link>

              {connected && (
                <Link to={createPageUrl("Notifications")}>
                  <Button variant="ghost" size="icon" className="theme-text-secondary hover:theme-text">
                    <Bell className="w-5 h-5" />
                  </Button>
                </Link>
              )}

              <WalletButton />
            </div>

            {/* Mobile Right Section */}
            <div className="flex lg:hidden items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                className="theme-text-secondary hover:theme-text"
              >
                {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </Button>

              {connected && (
                <Link to={createPageUrl("Notifications")}>
                  <Button variant="ghost" size="icon" className="theme-text-secondary hover:theme-text">
                    <Bell className="w-5 h-5" />
                  </Button>
                </Link>
              )}

              <WalletButton />

              <Button
                variant="ghost"
                size="icon"
                className="theme-text border-2 border-purple-500"
                onClick={() => setMobileMenuOpen(true)}
              >
                <Menu className="w-6 h-6" />
              </Button>
            </div>
          </div>
        </div>

        {/* Mobile Slide-in Drawer */}
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetContent side="right" className="theme-card border-l border-white/10 glass-effect p-0 flex flex-col w-[85vw] max-w-[360px] z-[200]">
            <SheetHeader className="p-4 border-b border-white/10">
              <SheetTitle className="text-left text-lg font-bold gradient-primary text-transparent bg-clip-text">
                Explore BloomFeed
              </SheetTitle>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto p-4 space-y-6 pb-[90px] no-scrollbar">
              <div className="space-y-2">
                <h3 className="text-xs theme-text-tertiary uppercase font-bold pl-2 mb-2">Explore Features</h3>
                {navItems.filter(item => !["Marketplace", "Search", "Reels", "Profile"].includes(item.name)).map((item) => (
                  <Link
                    key={item.name}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-sm transition-all ${
                      location.pathname === item.path
                        ? "gradient-primary text-white"
                        : "theme-text-secondary hover:bg-white/5 border border-white/5 bg-white/[0.02]"
                    }`}
                  >
                    <item.icon className="w-5 h-5" />
                    <span className="font-medium text-sm">{item.name}</span>
                    {item.badge && (
                      <Badge className="ml-auto bg-purple-500">
                        {item.badge}
                      </Badge>
                    )}
                    {item.hasLiveDot && (
                      <span className="w-2 h-2 bg-red-500 rounded-full live-pulse ml-auto" />
                    )}
                  </Link>
                ))}
              </div>

              <div className="pt-4 border-t border-white/10">
                <p className="text-xs theme-text-tertiary uppercase mb-3 px-2 font-bold">💰 Financial Tools</p>
                {connected && (
                  <div className="mb-4">
                    <ClaimRewardsButton />
                  </div>
                )}
                <div className="space-y-1">
                  {financialPages.map((item) => (
                    <Link
                      key={item.name}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 rounded-lg theme-text-secondary hover:bg-white/5 transition-all text-sm"
                    >
                      <item.icon className="w-5 h-5" />
                      <span className="font-medium">{item.name}</span>
                      {item.badge && (
                        <Badge className="ml-auto bg-purple-500">
                          {item.badge}
                        </Badge>
                      )}
                    </Link>
                  ))}
                </div>
              </div>

              {adminNavItems.length > 0 && (
                <div className="pt-4 border-t border-white/10">
                  <p className="text-xs theme-text-tertiary uppercase mb-3 px-2 font-bold text-yellow-500 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" />
                    Admin Tools
                  </p>
                  <div className="space-y-1">
                    {adminNavItems.map((item) => (
                      <Link
                        key={item.name}
                        to={item.path}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 rounded-lg theme-text-secondary hover:bg-white/5 text-sm"
                      >
                        <item.icon className="w-5 h-5" />
                        <span className="font-medium">{item.name}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </nav>

      {/* WALLET CONNECTION BANNER */}
      {user && !connected && (
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 border-b border-purple-400">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Wallet className="w-5 h-5 text-white" />
                <div>
                  <p className="text-white font-semibold">🔴 Connect Wallet (Mainnet)</p>
                  <p className="text-white/80 text-sm">Connect to Solana mainnet to mint NFTs, earn $BLOOM, and access all features</p>
                </div>
              </div>
              <Button
                onClick={connectWallet}
                disabled={connecting}
                size="lg"
                className="bg-white text-purple-600 hover:bg-gray-100 font-bold whitespace-nowrap"
              >
                {connecting ? (
                  <>Connecting...</>
                ) : (
                  <>
                    <Wallet className="w-4 h-4 mr-2" />
                    Connect to Mainnet
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      <main className="min-h-[calc(100vh-4rem)] pb-20 lg:pb-0">{children}</main>

      {/* NATIVE APP STYLE BOTTOM NAVIGATION BAR (Mobile Only) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-[100] theme-card border-t border-white/10 glass-effect p-2 px-4 shadow-[0_-10px_40px_rgba(0,0,0,0.3)]">
        <div className="flex items-center justify-between">
          <Link to={createPageUrl("Marketplace")} className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all ${location.pathname === createPageUrl("Marketplace") ? 'text-purple-500' : 'theme-text-secondary'}`}>
            <Home className="w-6 h-6 mb-1" />
            <span className="text-[10px] font-medium">Home</span>
          </Link>
          
          <Link to={createPageUrl("Search")} className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all ${location.pathname === createPageUrl("Search") ? 'text-purple-500' : 'theme-text-secondary'}`}>
            <Search className="w-6 h-6 mb-1" />
            <span className="text-[10px] font-medium">Search</span>
          </Link>

          <Link to={createPageUrl("Create")} className="relative -top-5">
            <div className="w-14 h-14 rounded-full gradient-primary flex items-center justify-center create-button-glow border-4 border-[#15161A]">
              <PlusSquare className="w-6 h-6 text-white" />
            </div>
          </Link>

          <Link to={createPageUrl("Reels")} className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all ${isReelsPage ? 'text-pink-500' : 'theme-text-secondary'}`}>
            <Play className="w-6 h-6 mb-1" />
            <span className="text-[10px] font-medium">Reels</span>
          </Link>
          
          <Link to={createPageUrl("Profile")} className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all ${location.pathname === createPageUrl("Profile") ? 'text-purple-500' : 'theme-text-secondary'}`}>
            <User className="w-6 h-6 mb-1" />
            <span className="text-[10px] font-medium">Profile</span>
          </Link>
        </div>
      </div>

      <Footer />

      <WalletOnboarding />

      <DailyLoginReward />
    </div>
  );
}

// Enhanced error boundary to catch all errors including providers
class TopLevelErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Critical Application Error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0a0b0d] flex flex-col items-center justify-center p-8 text-center font-sans">
          <div className="max-w-md w-full bg-[#15161A] border border-white/10 rounded-xl p-8 shadow-2xl">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Something went wrong</h1>
            <p className="text-gray-400 mb-6 text-sm">
              We encountered an unexpected error. Please try reloading the page.
            </p>
            
            {this.state.error && (
              <div className="bg-black/30 rounded-lg p-4 mb-6 text-left overflow-auto max-h-40">
                <p className="text-red-400 font-mono text-xs break-words">
                  {this.state.error.toString()}
                </p>
              </div>
            )}

            <div className="flex flex-col gap-3">
              <button
                onClick={() => window.location.reload()}
                className="w-full px-4 py-3 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors"
              >
                Reload Page
              </button>
              <button
                onClick={() => window.location.href = '/'}
                className="w-full px-4 py-3 bg-white/5 text-gray-300 font-medium rounded-lg hover:bg-white/10 transition-colors"
              >
                Go to Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function Layout({ children, currentPageName }) {
  const base44 = useBackend();
  return (
    <TopLevelErrorBoundary>
      <ThemeProvider>
        <SolanaWalletProvider>
          <LayoutContent children={children} currentPageName={currentPageName} />
        </SolanaWalletProvider>
      </ThemeProvider>
    </TopLevelErrorBoundary>
  );
}