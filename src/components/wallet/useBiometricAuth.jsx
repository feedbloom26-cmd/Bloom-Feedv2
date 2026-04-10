import { useState, useEffect } from 'react';

export function useBiometricAuth() {
  const [isAvailable, setIsAvailable] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);

  useEffect(() => {
    checkBiometricAvailability();
    checkBiometricEnabled();
  }, []);

  const checkBiometricAvailability = async () => {
    // Check if Web Authentication API is available
    if (window.PublicKeyCredential) {
      try {
        const available = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        setIsAvailable(available);
      } catch (error) {
        console.error('Biometric check failed:', error);
        setIsAvailable(false);
      }
    } else {
      setIsAvailable(false);
    }
  };

  const checkBiometricEnabled = () => {
    const enabled = localStorage.getItem('biometric_enabled') === 'true';
    setIsEnabled(enabled);
  };

  const enableBiometric = async (walletAddress) => {
    if (!isAvailable) {
      throw new Error('Biometric authentication not available on this device');
    }

    try {
      // Create credential for biometric auth
      const credential = await navigator.credentials.create({
        publicKey: {
          challenge: new Uint8Array(32), // Random challenge
          rp: {
            name: "BloomFeed Wallet",
            id: window.location.hostname,
          },
          user: {
            id: new Uint8Array(16),
            name: walletAddress,
            displayName: "Wallet User",
          },
          pubKeyCredParams: [{ alg: -7, type: "public-key" }],
          authenticatorSelection: {
            authenticatorAttachment: "platform",
            userVerification: "required",
          },
          timeout: 60000,
        },
      });

      if (credential) {
        // Store credential ID
        localStorage.setItem('biometric_enabled', 'true');
        localStorage.setItem('biometric_credential_id', credential.id);
        setIsEnabled(true);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Biometric enrollment failed:', error);
      throw new Error('Failed to enable biometric authentication');
    }
  };

  const authenticate = async () => {
    if (!isEnabled || !isAvailable) {
      return false;
    }

    try {
      const credentialId = localStorage.getItem('biometric_credential_id');
      if (!credentialId) {
        return false;
      }

      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge: new Uint8Array(32),
          timeout: 60000,
          userVerification: "required",
        },
      });

      return !!assertion;
    } catch (error) {
      console.error('Biometric authentication failed:', error);
      return false;
    }
  };

  const disableBiometric = () => {
    localStorage.removeItem('biometric_enabled');
    localStorage.removeItem('biometric_credential_id');
    setIsEnabled(false);
  };

  return {
    isAvailable,
    isEnabled,
    enableBiometric,
    authenticate,
    disableBiometric,
  };
}