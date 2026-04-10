import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  Plus, 
  Check, 
  Wallet, 
  Edit2,
  Loader2,
  ChevronRight
} from "lucide-react";
import { useSolanaWallet } from "./SolanaWalletProvider";

export default function AccountSwitcher({ isOpen, onClose }) {
  const { publicKey, refreshInAppWallet } = useSolanaWallet();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");

  useEffect(() => {
    if (isOpen) {
      loadAccounts();
    }
  }, [isOpen]);

  const loadAccounts = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('bloomfeed_token');
      const response = await fetch('/api/functions/getWalletAccounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
      const data = await response.json();
      
      if (data?.success) {
        setAccounts(data.accounts || []);
      }
    } catch (err) {
      console.error("Error loading accounts:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAccount = async () => {
    setCreating(true);
    try {
      const password = prompt('Enter your wallet password to create new account:');
      if (!password) {
        setCreating(false);
        return;
      }

      const token = localStorage.getItem('bloomfeed_token');
      const response = await fetch('/api/functions/createNewAccount', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ password }),
      });
      const data = await response.json();

      if (data?.success) {
        await loadAccounts();
        alert(`✅ Account created!\n\n${data.walletAddress}`);
      } else {
        alert(data.error || 'Failed to create account');
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleSwitchAccount = async (account) => {
    try {
      const token = localStorage.getItem('bloomfeed_token');
      const response = await fetch('/api/functions/switchAccount', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ accountId: account.id }),
      });
      const data = await response.json();

      if (data?.success) {
        await refreshInAppWallet();
        onClose();
        window.location.reload(); // Refresh to update UI
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRenameAccount = async (accountId) => {
    if (!editName.trim()) return;

    try {
      const token = localStorage.getItem('bloomfeed_token');
      const response = await fetch('/api/functions/renameAccount', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ 
          accountId: accountId,
          newName: editName.trim()
        }),
      });
      const data = await response.json();

      if (data?.success) {
        await loadAccounts();
        setEditingId(null);
        setEditName("");
      }
    } catch (err) {
      console.error("Error renaming:", err);
    }
  };

  const shortenAddress = (address) => {
    if (!address) return "";
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-purple-400" />
            Manage Accounts
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-purple-400" />
            </div>
          ) : (
            <>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {accounts.map((account) => {
                  const isActive = account.wallet_address === publicKey;
                  const isEditing = editingId === account.id;

                  return (
                    <div
                      key={account.id}
                      className={`p-4 rounded-lg border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-purple-500/20 border-purple-500/50'
                          : 'bg-white/5 border-white/10 hover:bg-white/10'
                      }`}
                      onClick={() => !isEditing && !isActive && handleSwitchAccount(account)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          {isEditing ? (
                            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                              <Input
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                className="bg-white/5 border-white/10 h-8 text-sm"
                                autoFocus
                              />
                              <Button
                                size="sm"
                                onClick={() => handleRenameAccount(account.id)}
                                className="h-8 px-3"
                              >
                                <Check className="w-4 h-4" />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold theme-text">
                                {account.wallet_name}
                              </h3>
                              {isActive && (
                                <span className="px-2 py-0.5 bg-green-500/20 text-green-400 text-xs rounded">
                                  Active
                                </span>
                              )}
                            </div>
                          )}
                          <p className="text-sm theme-text-tertiary font-mono mt-1">
                            {shortenAddress(account.wallet_address)}
                          </p>
                        </div>
                        
                        {!isEditing && (
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingId(account.id);
                                setEditName(account.wallet_name);
                              }}
                              className="h-8 w-8"
                            >
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            {!isActive && (
                              <ChevronRight className="w-5 h-5 text-gray-400" />
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <Button
                onClick={handleCreateAccount}
                disabled={creating}
                className="w-full gradient-primary"
              >
                {creating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 mr-2" />
                    Create New Account
                  </>
                )}
              </Button>

              <Alert className="bg-blue-500/10 border-blue-500/30">
                <AlertDescription className="text-blue-200 text-sm">
                  All accounts share the same recovery phrase and password.
                </AlertDescription>
              </Alert>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}