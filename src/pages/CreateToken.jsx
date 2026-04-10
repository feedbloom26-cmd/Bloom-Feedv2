import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Coins, 
  Upload, 
  AlertCircle, 
  CheckCircle, 
  Loader2, 
  Copy, 
  ExternalLink,
  Shield,
  Lock,
  Unlock,
  Info,
  Bug
} from "lucide-react";
import { motion } from "framer-motion";
import { useSolanaWallet } from "../components/wallet/SolanaWalletProvider";
import { processPaymentAndCall } from "../components/token/PaymentHelper";

export default function CreateToken() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const { connected, publicKey, wallet, connectWallet, connecting } = useSolanaWallet();
  
  // Token Details
  const [tokenName, setTokenName] = useState("");
  const [tokenSymbol, setTokenSymbol] = useState("");
  const [decimals, setDecimals] = useState(9);
  const [initialSupply, setInitialSupply] = useState("");
  const [description, setDescription] = useState("");
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  
  // Mintability Control
  const [isMintable, setIsMintable] = useState(false);
  
  // Creation State
  const [creating, setCreating] = useState(false);
  const [createdToken, setCreatedToken] = useState(null);
  const [error, setError] = useState(null);
  
  // Testing
  const [testing, setTesting] = useState(false);
  const [testResults, setTestResults] = useState(null);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  const runSetupTest = async () => {
    setTesting(true);
    setTestResults(null);
    try {
      const result = await base44.functions.invoke('testSolanaSetup', {});
      console.log('Test results:', result);
      setTestResults(result.data);
    } catch (error) {
      console.error('Test error:', error);
      setTestResults({
        success: false,
        error: error.message
      });
    }
    setTesting(false);
  };

  const handleLogoSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("Logo file is too large. Maximum size is 2MB.");
        return;
      }
      
      if (!file.type.startsWith('image/')) {
        alert("Please select a valid image file.");
        return;
      }

      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  const validateForm = () => {
    if (!tokenName.trim()) {
      setError("Token name is required");
      return false;
    }
    if (!tokenSymbol.trim()) {
      setError("Token symbol is required");
      return false;
    }
    if (tokenSymbol.length > 10) {
      setError("Token symbol must be 10 characters or less");
      return false;
    }
    if (!initialSupply || parseFloat(initialSupply) <= 0) {
      setError("Initial supply must be greater than 0");
      return false;
    }
    if (decimals < 0 || decimals > 9) {
      setError("Decimals must be between 0 and 9");
      return false;
    }
    return true;
  };

  const handleCreateToken = async () => {
    setError(null);
    
    if (!connected || !publicKey) {
      alert("Please connect your wallet to create a token");
      return;
    }

    if (!validateForm()) {
      return;
    }

    const confirmed = window.confirm(
      `⚠️ Create New SPL Token?\n\n` +
      `Token Name: ${tokenName}\n` +
      `Symbol: ${tokenSymbol}\n` +
      `Initial Supply: ${parseFloat(initialSupply).toLocaleString()} ${tokenSymbol}\n` +
      `Decimals: ${decimals}\n` +
      `Mintable: ${isMintable ? "YES - You can mint more tokens later" : "NO - Fixed supply forever"}\n\n` +
      `${!isMintable ? "⚠️ WARNING: Mint authority will be PERMANENTLY DISABLED!\nYou will NEVER be able to mint more tokens.\nThis action is IRREVERSIBLE.\n\n" : ""}` +
      `💰 Service Fee: $3.00 USD in SOL\n` +
      `Network: Solana Mainnet\n` +
      `Gas: ~0.01 SOL\n\n` +
      `Continue?`
    );

    if (!confirmed) return;

    setCreating(true);

    try {
      // Upload logo if provided
      let logoUri = null;
      if (logoFile) {
        const { file_url } = await base44.integrations.Core.UploadFile({ 
          file: logoFile 
        });
        logoUri = file_url;
      }

      // Process payment and call backend function
      const result = await processPaymentAndCall(wallet, publicKey, 'createSPLToken', {
        token_name: tokenName,
        token_symbol: tokenSymbol,
        decimals: decimals,
        initial_supply: parseFloat(initialSupply),
        description: description || `${tokenName} - ${tokenSymbol}`,
        logo_uri: logoUri,
        disable_mint_authority: !isMintable,
        creator_wallet: publicKey
      });

      console.log('Token creation result:', result);

      if (result.data.success) {
        setCreatedToken(result.data);
        
        alert(
          `✅ Token Created Successfully!\n\n` +
          `Token Name: ${tokenName}\n` +
          `Symbol: ${tokenSymbol}\n` +
          `Mint Address: ${result.data.mint_address}\n` +
          `${!isMintable ? "🔒 Mint Authority: DISABLED (Fixed Supply)\n" : "🔓 Mint Authority: ACTIVE (Mintable)\n"}` +
          `Initial Supply: ${parseFloat(initialSupply).toLocaleString()} ${tokenSymbol}\n\n` +
          `Transaction: ${result.data.signature}\n\n` +
          `Save the mint address for your records!`
        );
      } else {
        throw new Error(result.data.error || "Token creation failed");
      }
    } catch (error) {
      console.error("Error creating token:", error);
      setError(error.message || "Failed to create token");
      alert(`Failed to create token: ${error.message}\n\nPlease check the browser console for details.`);
    }

    setCreating(false);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
  };

  const resetForm = () => {
    setTokenName("");
    setTokenSymbol("");
    setDecimals(9);
    setInitialSupply("");
    setDescription("");
    setLogoFile(null);
    setLogoPreview(null);
    setIsMintable(false);
    setCreatedToken(null);
    setError(null);
  };

  if (!user) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center p-4">
        <Card className="theme-card border-white/10 max-w-md">
          <CardContent className="p-8 text-center">
            <Coins className="w-16 h-16 mx-auto mb-4 text-purple-500" />
            <h2 className="text-2xl font-bold theme-text mb-2">Sign In Required</h2>
            <p className="theme-text-secondary">
              Sign in to create your own Solana SPL tokens.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (createdToken) {
    return (
      <div className="min-h-screen theme-bg p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="theme-card border-white/10 overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <CheckCircle className="w-12 h-12 text-green-500" />
                  <div>
                    <CardTitle className="text-3xl theme-text">Token Created Successfully! 🎉</CardTitle>
                    <CardDescription className="theme-text-secondary">
                      Your new SPL token is now live on Solana Mainnet
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="p-8 space-y-6">
                {/* Token Info */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <Label className="text-sm theme-text-tertiary">Token Name</Label>
                      <p className="text-2xl font-bold theme-text">{tokenName}</p>
                    </div>
                    
                    <div>
                      <Label className="text-sm theme-text-tertiary">Symbol</Label>
                      <p className="text-xl font-bold theme-text">{tokenSymbol}</p>
                    </div>
                    
                    <div>
                      <Label className="text-sm theme-text-tertiary">Initial Supply</Label>
                      <p className="text-xl font-bold theme-text">
                        {parseFloat(initialSupply).toLocaleString()} {tokenSymbol}
                      </p>
                    </div>
                    
                    <div>
                      <Label className="text-sm theme-text-tertiary">Decimals</Label>
                      <p className="text-lg theme-text">{decimals}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {logoPreview && (
                      <img 
                        src={logoPreview} 
                        alt={tokenName}
                        className="w-32 h-32 rounded-full object-cover border-4 border-purple-500"
                      />
                    )}
                    
                    <div>
                      <Label className="text-sm theme-text-tertiary mb-2 block">Mintability Status</Label>
                      {isMintable ? (
                        <Badge className="bg-orange-500/20 text-orange-300 border-orange-500/30 px-3 py-1">
                          <Unlock className="w-4 h-4 mr-2" />
                          Mintable - Can create more tokens
                        </Badge>
                      ) : (
                        <Badge className="bg-green-500/20 text-green-300 border-green-500/30 px-3 py-1">
                          <Lock className="w-4 h-4 mr-2" />
                          Fixed Supply - Mint Authority Disabled
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* Important Addresses */}
                <div className="space-y-4 p-4 bg-white/5 rounded-xl">
                  <div>
                    <Label className="text-sm theme-text-tertiary mb-2 block">Mint Address (Token Contract)</Label>
                    <div className="flex items-center gap-2 bg-black/20 rounded-lg p-3">
                      <code className="flex-1 text-sm theme-text break-all">
                        {createdToken.mint_address}
                      </code>
                      <Button
                        onClick={() => copyToClipboard(createdToken.mint_address)}
                        variant="ghost"
                        size="icon"
                        className="flex-shrink-0"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                      <Button
                        onClick={() => window.open(`https://solscan.io/token/${createdToken.mint_address}?cluster=mainnet-beta`, '_blank')}
                        variant="ghost"
                        size="icon"
                        className="flex-shrink-0"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm theme-text-tertiary mb-2 block">Transaction Signature</Label>
                    <div className="flex items-center gap-2 bg-black/20 rounded-lg p-3">
                      <code className="flex-1 text-sm theme-text break-all">
                        {createdToken.signature}
                      </code>
                      <Button
                        onClick={() => copyToClipboard(createdToken.signature)}
                        variant="ghost"
                        size="icon"
                        className="flex-shrink-0"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                      <Button
                        onClick={() => window.open(`https://solscan.io/tx/${createdToken.signature}?cluster=mainnet-beta`, '_blank')}
                        variant="ghost"
                        size="icon"
                        className="flex-shrink-0"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {createdToken.metadata_uri && (
                    <div>
                      <Label className="text-sm theme-text-tertiary mb-2 block">Metadata URI</Label>
                      <div className="flex items-center gap-2 bg-black/20 rounded-lg p-3">
                        <code className="flex-1 text-sm theme-text break-all">
                          {createdToken.metadata_uri}
                        </code>
                        <Button
                          onClick={() => copyToClipboard(createdToken.metadata_uri)}
                          variant="ghost"
                          size="icon"
                          className="flex-shrink-0"
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Important Notice */}
                <Alert className="border-blue-500/30 bg-blue-500/10">
                  <Info className="h-4 w-4 text-blue-400" />
                  <AlertDescription className="text-blue-300">
                    <strong>Important:</strong> Save the mint address ({createdToken.mint_address}). 
                    This is your token's unique identifier on Solana. You'll need it to manage your token, 
                    create liquidity pools, and list on DEXs.
                  </AlertDescription>
                </Alert>

                {!isMintable && (
                  <Alert className="border-green-500/30 bg-green-500/10">
                    <Lock className="h-4 w-4 text-green-400" />
                    <AlertDescription className="text-green-300">
                      <strong>Fixed Supply Token:</strong> Mint authority has been permanently disabled. 
                      The total supply of {parseFloat(initialSupply).toLocaleString()} {tokenSymbol} can never be increased. 
                      This provides maximum transparency and trust for token holders.
                    </AlertDescription>
                  </Alert>
                )}

                {/* Action Buttons */}
                <div className="flex gap-3">
                  <Button
                    onClick={resetForm}
                    className="flex-1 gradient-primary"
                  >
                    Create Another Token
                  </Button>
                  <Button
                    onClick={() => window.open(`https://solscan.io/token/${createdToken.mint_address}?cluster=mainnet-beta`, '_blank')}
                    variant="outline"
                    className="flex-1 border-white/20"
                  >
                    View on Solscan
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 gradient-primary rounded-full flex items-center justify-center">
              <Coins className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold theme-text">Create SPL Token</h1>
              <p className="theme-text-secondary">Launch your own token on Solana Mainnet</p>
            </div>
          </div>

          {/* Wallet Connection Alert */}
          {!connected && (
            <Alert className="border-orange-500/30 bg-orange-500/10">
              <AlertCircle className="h-4 w-4 text-orange-400" />
              <AlertDescription className="text-orange-300">
                <strong>Wallet Required:</strong> Connect your Phantom wallet to create a token.
                <Button
                  onClick={connectWallet}
                  disabled={connecting}
                  size="sm"
                  className="ml-3 gradient-primary"
                >
                  {connecting ? "Connecting..." : "Connect Wallet"}
                </Button>
              </AlertDescription>
            </Alert>
          )}
        </motion.div>

        {/* Test Setup Button */}
        <Card className="theme-card border-yellow-500/30 bg-yellow-500/5">
          <CardContent className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Bug className="w-5 h-5 text-yellow-400" />
                  <h3 className="font-bold theme-text">Setup Diagnostics</h3>
                </div>
                <p className="text-sm theme-text-secondary mb-4">
                  Run this test to verify your Solana setup and environment variables are configured correctly.
                </p>
                
                {testResults && (
                  <div className="space-y-3 mb-4">
                    {testResults.success === false && testResults.error ? (
                      <Alert className="border-red-500/30 bg-red-500/10">
                        <AlertCircle className="h-4 w-4 text-red-400" />
                        <AlertDescription className="text-red-300">
                          <strong>Test Failed:</strong> {testResults.error}
                        </AlertDescription>
                      </Alert>
                    ) : (
                      <>
                        <div className="bg-white/5 rounded-lg p-4">
                          <p className="text-sm font-semibold theme-text mb-2">
                            Results: {testResults.summary?.passed}/{testResults.summary?.total} tests passed
                          </p>
                          <div className="space-y-2">
                            {testResults.tests?.map((test, i) => (
                              <div key={i} className="flex items-center gap-2 text-sm">
                                {test.status === 'PASS' ? (
                                  <CheckCircle className="w-4 h-4 text-green-400" />
                                ) : (
                                  <AlertCircle className="w-4 h-4 text-red-400" />
                                )}
                                <span className={test.status === 'PASS' ? 'text-green-300' : 'text-red-300'}>
                                  {test.name}: {test.message}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                        {testResults.summary?.ready ? (
                          <Alert className="border-green-500/30 bg-green-500/10">
                            <CheckCircle className="h-4 w-4 text-green-400" />
                            <AlertDescription className="text-green-300">
                              <strong>✅ All systems ready!</strong> You can now create tokens.
                            </AlertDescription>
                          </Alert>
                        ) : (
                          <Alert className="border-red-500/30 bg-red-500/10">
                            <AlertCircle className="h-4 w-4 text-red-400" />
                            <AlertDescription className="text-red-300">
                              <strong>⚠️ Setup issues detected.</strong> Please fix the failed tests above before creating tokens.
                            </AlertDescription>
                          </Alert>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
              <Button
                onClick={runSetupTest}
                disabled={testing}
                variant="outline"
                className="border-yellow-500/30 text-yellow-300"
              >
                {testing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Testing...
                  </>
                ) : (
                  <>
                    <Bug className="w-4 h-4 mr-2" />
                    Run Test
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Fix Token Metadata */}
        <Card className="theme-card border-blue-500/30 bg-blue-500/5">
          <CardHeader>
            <CardTitle className="theme-text flex items-center gap-2">
              <Info className="w-5 h-5 text-blue-400" />
              Fix Token Metadata - $3 USD
            </CardTitle>
            <CardDescription className="theme-text-secondary">
              Add or update metadata for an existing token that shows as "Unknown"
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert className="border-blue-500/30 bg-blue-500/10">
              <Info className="h-4 w-4 text-blue-400" />
              <AlertDescription className="text-blue-300 text-sm">
                If your token shows as "Unknown" on explorers, use this to add metadata (name, symbol, logo, description)
              </AlertDescription>
            </Alert>
            <div>
              <Label className="theme-text mb-2 block">Token Mint Address</Label>
              <Input
                placeholder="Paste your token mint address"
                className="bg-white/5 border-white/10 theme-text"
                id="fix-metadata-mint-address"
              />
            </div>
            <div>
              <Label className="theme-text mb-2 block">Token Name</Label>
              <Input
                placeholder="e.g., Bloom Token"
                className="bg-white/5 border-white/10 theme-text"
                id="fix-metadata-name"
              />
            </div>
            <div>
              <Label className="theme-text mb-2 block">Token Symbol</Label>
              <Input
                placeholder="e.g., BLMT"
                className="bg-white/5 border-white/10 theme-text"
                id="fix-metadata-symbol"
              />
            </div>
            <div>
              <Label className="theme-text mb-2 block">Description (Optional)</Label>
              <Textarea
                placeholder="Describe your token..."
                className="bg-white/5 border-white/10 theme-text resize-none h-20"
                id="fix-metadata-description"
              />
            </div>
            <div>
              <Label className="theme-text mb-2 block">Logo URL (Optional)</Label>
              <Input
                placeholder="https://..."
                className="bg-white/5 border-white/10 theme-text"
                id="fix-metadata-logo"
              />
            </div>
            <Button
              onClick={async () => {
                const mintAddress = document.getElementById('fix-metadata-mint-address').value;
                const name = document.getElementById('fix-metadata-name').value;
                const symbol = document.getElementById('fix-metadata-symbol').value;
                const description = document.getElementById('fix-metadata-description').value;
                const logo = document.getElementById('fix-metadata-logo').value;

                if (!mintAddress || !name || !symbol) {
                  alert('Please fill in mint address, name, and symbol');
                  return;
                }

                const confirmed = window.confirm(
                  `Add Metadata to Token?\n\n` +
                  `Mint: ${mintAddress}\n` +
                  `Name: ${name}\n` +
                  `Symbol: ${symbol}\n\n` +
                  `💰 Service Fee: $3.00 USD in SOL\n` +
                  `Gas: ~0.005 SOL\n\n` +
                  `Continue?`
                );

                if (!confirmed) return;

                setCreating(true);
                setError(null);

                try {
                  const result = await processPaymentAndCall(wallet, publicKey, 'updateTokenMetadata', {
                    mint_address: mintAddress,
                    token_name: name,
                    token_symbol: symbol,
                    description: description || `${name} - ${symbol}`,
                    logo_uri: logo || ''
                  });

                  if (result.data.success) {
                    alert(
                      `✅ Metadata Added!\n\n` +
                      `Your token will now show:\n` +
                      `Name: ${name}\n` +
                      `Symbol: ${symbol}\n\n` +
                      `Transaction: ${result.data.signature}\n\n` +
                      `Check Solscan in a few moments to see the updates.`
                    );
                    // Clear form
                    document.getElementById('fix-metadata-mint-address').value = '';
                    document.getElementById('fix-metadata-name').value = '';
                    document.getElementById('fix-metadata-symbol').value = '';
                    document.getElementById('fix-metadata-description').value = '';
                    document.getElementById('fix-metadata-logo').value = '';
                  } else {
                    throw new Error(result.data.error);
                  }
                } catch (error) {
                  console.error('Error:', error);
                  console.error('Full error response:', JSON.stringify(error.response?.data, null, 2));
                  const errorData = error.response?.data;
                  const errorMsg = errorData?.error || errorData?.details || error.message;
                  setError(errorMsg);
                  alert(
                    `❌ Failed to Add Metadata\n\n` +
                    `Error: ${errorMsg}\n\n` +
                    (errorData?.stack ? `Stack: ${errorData.stack.slice(0, 200)}...\n\n` : '') +
                    `Check browser console for full error details.`
                  );
                } finally {
                  setCreating(false);
                }
              }}
              disabled={creating}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              {creating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Adding Metadata...
                </>
              ) : (
                <>
                  <Info className="w-4 h-4 mr-2" />
                  Add Token Metadata
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Revoke Mint Authority */}
        <Card className="theme-card border-red-500/30 bg-red-500/5">
          <CardHeader>
            <CardTitle className="theme-text flex items-center gap-2">
              <Lock className="w-5 h-5 text-red-400" />
              Disable Mint Authority - $3 USD (Permanent)
            </CardTitle>
            <CardDescription className="theme-text-secondary">
              Have an existing token? Permanently disable mint authority to create a fixed supply.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert className="border-yellow-500/30 bg-yellow-500/10">
              <AlertCircle className="h-4 w-4 text-yellow-400" />
              <AlertDescription className="text-yellow-300 text-sm">
                <strong>⚠️ WARNING:</strong> This action is IRREVERSIBLE. Once disabled, you can NEVER mint more tokens. The supply will be FIXED FOREVER.
              </AlertDescription>
            </Alert>
            <div>
              <Label className="theme-text mb-2 block">Token Mint Address</Label>
              <Input
                placeholder="Paste your token mint address here"
                className="bg-white/5 border-white/10 theme-text"
                id="revoke-mint-address"
              />
              <p className="text-xs theme-text-tertiary mt-1">
                The platform wallet must be the current mint authority
              </p>
            </div>
            <Button
              onClick={async () => {
                const mintAddress = document.getElementById('revoke-mint-address').value;
                if (!mintAddress) {
                  alert('Please enter the mint address');
                  return;
                }

                const confirmed = window.confirm(
                  `⚠️ DISABLE MINT AUTHORITY?\n\n` +
                  `Token: ${mintAddress}\n\n` +
                  `This action is PERMANENT and IRREVERSIBLE.\n` +
                  `After this, you will NEVER be able to mint more tokens.\n` +
                  `The supply will be FIXED FOREVER.\n\n` +
                  `💰 Service Fee: $3.00 USD in SOL\n\n` +
                  `Are you absolutely sure?`
                );

                if (!confirmed) return;

                const doubleConfirm = window.confirm(
                  `FINAL CONFIRMATION\n\n` +
                  `This is your last chance to cancel.\n\n` +
                  `Click OK to PERMANENTLY disable mint authority.`
                );

                if (!doubleConfirm) return;

                setCreating(true);
                setError(null);

                try {
                  const result = await processPaymentAndCall(wallet, publicKey, 'revokeMintAuthority', {
                    mint_address: mintAddress
                  });
                  
                  if (result.data.success) {
                    alert(
                      `✅ Mint Authority Disabled!\n\n` +
                      `Your token now has a FIXED SUPPLY.\n` +
                      `No one can ever mint more tokens.\n\n` +
                      `Transaction: ${result.data.signature}\n\n` +
                      `View on Solscan: ${result.data.explorer_url}`
                    );
                    document.getElementById('revoke-mint-address').value = '';
                  } else {
                    throw new Error(result.data.error);
                  }
                } catch (error) {
                  console.error('Error:', error);
                  console.error('Error response:', error.response?.data);
                  const errorMsg = error.response?.data?.error || error.response?.data?.details || error.message;
                  setError(errorMsg);
                  // Show detailed error message
                  if (errorMsg.includes('Platform wallet is not the mint authority')) {
                    alert(
                      `⚠️ Cannot Revoke Mint Authority\n\n` +
                      `The platform wallet is not the current mint authority.\n\n` +
                      `This token was created with a MINTABLE setting, so the mint authority ` +
                      `was transferred to YOUR wallet (${publicKey?.slice(0, 8)}...${publicKey?.slice(-8)}).\n\n` +
                      `To disable mint authority:\n` +
                      `1. Use Solana CLI or a wallet tool like Solflare\n` +
                      `2. Or create a NEW token with "Fixed Supply" option (mint authority disabled from start)\n\n` +
                      `The platform can only revoke authority for tokens where the platform wallet is still the authority.`
                    );
                  } else {
                    alert(`Failed: ${errorMsg}\n\nCheck browser console for details.`);
                  }
                } finally {
                  setCreating(false);
                }
              }}
              disabled={creating}
              className="w-full bg-red-600 hover:bg-red-700"
            >
              {creating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Disabling...
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4 mr-2" />
                  Permanently Disable Mint Authority
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Main Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="theme-card border-white/10">
            <CardHeader>
              <CardTitle className="theme-text">Token Configuration</CardTitle>
              <CardDescription className="theme-text-secondary">
                Fill in the details for your new SPL token
              </CardDescription>
            </CardHeader>
            
            <CardContent className="space-y-6">
              {/* Basic Info */}
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label className="theme-text mb-2 block">Token Name *</Label>
                  <Input
                    value={tokenName}
                    onChange={(e) => setTokenName(e.target.value)}
                    placeholder="e.g., Bloom Token"
                    className="bg-white/5 border-white/10 theme-text"
                    disabled={creating}
                  />
                  <p className="text-xs theme-text-tertiary mt-1">Full name of your token</p>
                </div>

                <div>
                  <Label className="theme-text mb-2 block">Token Symbol *</Label>
                  <Input
                    value={tokenSymbol}
                    onChange={(e) => setTokenSymbol(e.target.value.toUpperCase())}
                    placeholder="e.g., BLOOM"
                    maxLength={10}
                    className="bg-white/5 border-white/10 theme-text"
                    disabled={creating}
                  />
                  <p className="text-xs theme-text-tertiary mt-1">Ticker symbol (max 10 chars)</p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label className="theme-text mb-2 block">Initial Supply *</Label>
                  <Input
                    type="number"
                    value={initialSupply}
                    onChange={(e) => setInitialSupply(e.target.value)}
                    placeholder="e.g., 10000000000"
                    className="bg-white/5 border-white/10 theme-text"
                    disabled={creating}
                  />
                  <p className="text-xs theme-text-tertiary mt-1">
                    Total tokens to mint initially (e.g., 10 billion = 10000000000)
                  </p>
                </div>

                <div>
                  <Label className="theme-text mb-2 block">Decimals *</Label>
                  <Input
                    type="number"
                    value={decimals}
                    onChange={(e) => setDecimals(parseInt(e.target.value) || 0)}
                    min={0}
                    max={9}
                    className="bg-white/5 border-white/10 theme-text"
                    disabled={creating}
                  />
                  <p className="text-xs theme-text-tertiary mt-1">
                    Decimal places (9 is standard, like SOL)
                  </p>
                </div>
              </div>

              {/* Description */}
              <div>
                <Label className="theme-text mb-2 block">Description (Optional)</Label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your token's purpose and utility..."
                  className="bg-white/5 border-white/10 theme-text resize-none h-24"
                  disabled={creating}
                />
              </div>

              {/* Logo Upload */}
              <div>
                <Label className="theme-text mb-2 block">Token Logo (Optional)</Label>
                <div className="flex items-center gap-4">
                  {logoPreview && (
                    <img 
                      src={logoPreview} 
                      alt="Logo preview"
                      className="w-20 h-20 rounded-full object-cover border-2 border-purple-500"
                    />
                  )}
                  <div className="flex-1">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoSelect}
                      className="hidden"
                      id="logo-upload"
                      disabled={creating}
                    />
                    <label htmlFor="logo-upload">
                      <Button
                        type="button"
                        variant="outline"
                        className="border-white/20 theme-text cursor-pointer"
                        disabled={creating}
                        asChild
                      >
                        <span>
                          <Upload className="w-4 h-4 mr-2" />
                          {logoFile ? "Change Logo" : "Upload Logo"}
                        </span>
                      </Button>
                    </label>
                    <p className="text-xs theme-text-tertiary mt-1">PNG, JPG (max 2MB)</p>
                  </div>
                </div>
              </div>

              {/* Mintability Control - MOST IMPORTANT */}
              <div className="p-6 bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-xl border border-purple-500/30">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {isMintable ? (
                        <Unlock className="w-5 h-5 text-orange-400" />
                      ) : (
                        <Lock className="w-5 h-5 text-green-400" />
                      )}
                      <Label className="text-lg font-bold theme-text">
                        Token Mintability
                      </Label>
                    </div>
                    <p className="theme-text-secondary text-sm mb-3">
                      {isMintable ? (
                        <span className="text-orange-300">
                          <strong>Mintable:</strong> You can create more tokens in the future. 
                          Mint authority will remain active.
                        </span>
                      ) : (
                        <span className="text-green-300">
                          <strong>Fixed Supply:</strong> Mint authority will be PERMANENTLY DISABLED after creation. 
                          Total supply will be locked at {initialSupply || "0"} {tokenSymbol || "tokens"} FOREVER. 
                          This is IRREVERSIBLE and provides maximum trust for investors.
                        </span>
                      )}
                    </p>
                    
                    {!isMintable && (
                      <Alert className="border-yellow-500/30 bg-yellow-500/10 mt-3">
                        <AlertCircle className="h-4 w-4 text-yellow-400" />
                        <AlertDescription className="text-yellow-300 text-xs">
                          <strong>⚠️ WARNING:</strong> Once created with fixed supply, you can NEVER mint more tokens. 
                          This action cannot be undone. Perfect for investor confidence but means no future token creation.
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                  
                  <Switch
                    checked={isMintable}
                    onCheckedChange={setIsMintable}
                    disabled={creating}
                    className="data-[state=checked]:bg-orange-500"
                  />
                </div>
              </div>

              {/* Error Display */}
              {error && (
                <Alert className="border-red-500/30 bg-red-500/10">
                  <AlertCircle className="h-4 w-4 text-red-400" />
                  <AlertDescription className="text-red-300">
                    {error}
                  </AlertDescription>
                </Alert>
              )}

              {/* Cost Estimate */}
              <Alert className="border-blue-500/30 bg-blue-500/10">
                <Info className="h-4 w-4 text-blue-400" />
                <AlertDescription className="text-blue-300">
                  <strong>Service Fee:</strong> $3.00 USD paid in SOL<br/>
                  <strong>Gas Cost:</strong> ~0.01 SOL for token creation + metadata storage on Solana Mainnet
                </AlertDescription>
              </Alert>

              {/* Submit Button */}
              <Button
                onClick={handleCreateToken}
                disabled={creating || !connected}
                className="w-full gradient-primary py-6 text-lg"
              >
                {creating ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Creating Token on Mainnet...
                  </>
                ) : (
                  <>
                    <Coins className="w-5 h-5 mr-2" />
                    Create Token on Solana Mainnet
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}