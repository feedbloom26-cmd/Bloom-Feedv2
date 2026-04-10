import { backendProxy as base44 } from "@/hooks/useBackend";

// Get current SOL price from CoinGecko
export async function getSolPrice() {
  try {
    const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd');
    const data = await response.json();
    return data.solana.usd;
  } catch (error) {
    console.error('Error fetching SOL price:', error);
    return 150;
  }
}

// Calculate SOL amount for $3
export async function calculatePaymentAmount() {
  const solPrice = await getSolPrice();
  const usdAmount = 3;
  const solAmount = usdAmount / solPrice;
  return solAmount;
}

// Send payment using backend function
export async function sendPayment(publicKey, solAmount) {
  if (!publicKey) {
    throw new Error('Wallet not connected');
  }

  const PLATFORM_FEE_WALLET = 'CLTKuwBMUTub7BGMJif1FTJpb9bK7bNHJAUxyy1sTdpL';

  // Call backend to create transaction
  const result = await base44.functions.invoke('createPaymentTransaction', {
    from_wallet: publicKey,
    to_wallet: PLATFORM_FEE_WALLET,
    amount_sol: solAmount
  });

  if (!result.data.success) {
    throw new Error(result.data.error);
  }

  return result.data.transaction_data;
}

export async function processPaymentAndCall(wallet, publicKey, functionName, params) {
  const solAmount = await calculatePaymentAmount();
  const solPrice = await getSolPrice();
  
  const confirmed = window.confirm(
    `💰 Service Fee: $3.00 USD\n\n` +
    `Amount: ${solAmount.toFixed(4)} SOL\n` +
    `(≈ $${(solAmount * solPrice).toFixed(2)} USD at current rate)\n\n` +
    `This fee supports platform maintenance and development.\n\n` +
    `Continue with payment?`
  );

  if (!confirmed) {
    throw new Error('Payment cancelled by user');
  }

  console.log('💰 Processing payment of', solAmount.toFixed(4), 'SOL...');
  
  // Get transaction from backend
  const txData = await sendPayment(publicKey, solAmount);
  
  // Sign and send with Phantom
  const signedTx = await wallet.signTransaction(txData.transaction);
  const signature = await wallet.sendRawTransaction(signedTx.serialize());
  
  console.log('✅ Payment sent:', signature);

  // Wait for confirmation
  await new Promise(resolve => setTimeout(resolve, 3000));

  // Call the backend function with payment proof
  return await base44.functions.invoke(functionName, {
    ...params,
    payment_signature: signature
  });
}