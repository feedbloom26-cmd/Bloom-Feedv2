
import React, { useState } from "react";
import { motion } from "framer-motion";
import { HelpCircle, Search, ChevronDown, ChevronUp, Wallet, Image, DollarSign, Shield, Users, MessageCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { MainnetWarning, WalletSafetyTips, TransactionCostInfo, HowToGetStarted } from "../components/UserEducation";

export default function HelpCenter() {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedCategory, setExpandedCategory] = useState(null);
  const [expandedFaq, setExpandedFaq] = useState(null);

  const categories = [
    {
      icon: Wallet,
      title: "Getting Started",
      description: "Learn the basics of BloomFeed",
      faqs: [
        {
          question: "How do I connect my wallet?",
          answer: "Click the 'Connect Wallet' button in the top right corner and select your preferred Web3 wallet (MetaMask, Phantom, etc.). Follow the prompts in your wallet to approve the connection. Make sure you're on the correct blockchain network."
        },
        {
          question: "What wallets are supported?",
          answer: "BloomFeed supports all major Web3 wallets including MetaMask, Phantom, Coinbase Wallet, WalletConnect, and more. For Solana NFTs, we recommend Phantom. For Ethereum and Polygon, MetaMask works great."
        },
        {
          question: "Do I need cryptocurrency to use BloomFeed?",
          answer: "You need cryptocurrency to purchase NFTs and pay blockchain transaction fees (gas). However, you can browse, create an account, and explore the platform for free. $BLOOM tokens can be earned through platform activities."
        },
        {
          question: "How do I create my profile?",
          answer: "After connecting your wallet, click on the Profile icon and then 'Edit Profile'. You can add a profile picture, banner image, bio, and social links. Your wallet address serves as your unique identifier."
        }
      ]
    },
    {
      icon: Image,
      title: "Buying & Selling NFTs",
      description: "Learn how to trade NFTs",
      faqs: [
        {
          question: "How do I buy an NFT?",
          answer: "Browse or search for NFTs, click on one you like, and click 'Buy Now'. Review the details and confirm the transaction in your wallet. You'll pay the NFT price plus gas fees. Once confirmed, the NFT will appear in your collection."
        },
        {
          question: "How do I create and sell my own NFT?",
          answer: "Click 'Create' in the navigation, upload your artwork, add details (title, description, properties), set your price and royalty percentage, then click 'Create NFT'. You'll need to pay a one-time minting fee. Once minted, your NFT will be listed for sale."
        },
        {
          question: "What are gas fees?",
          answer: "Gas fees are transaction costs paid to blockchain validators to process your transaction. Fees vary by network and congestion. Solana fees are typically under $0.01, while Ethereum fees can range from a few dollars to much more during peak times."
        },
        {
          question: "Can I make an offer below the listing price?",
          answer: "Yes! Click 'Make Offer' on any listed NFT and enter your offer amount. The owner will be notified and can accept, reject, or counter your offer. Offers expire after 7 days unless specified otherwise."
        }
      ]
    },
    {
      icon: DollarSign,
      title: "$BLOOM Token",
      description: "Understanding our platform token",
      faqs: [
        {
          question: "What is $BLOOM?",
          answer: "$BLOOM is BloomFeed's native utility token. It's used for rewarding creators, tipping content, accessing premium features, and participating in platform governance. You earn $BLOOM by creating content, engaging with the community, and participating in activities."
        },
        {
          question: "How do I earn $BLOOM tokens?",
          answer: "Earn $BLOOM by: Creating NFTs (+20 BLOOM), Posting content (+10 BLOOM), Receiving tips from others, Going live and streaming, Engaging with posts (likes, comments), Daily login bonuses, and Completing challenges."
        },
        {
          question: "Can I convert $BLOOM to real money?",
          answer: "$BLOOM is a utility token for use within BloomFeed. It can be used to tip creators, unlock features, and participate in the ecosystem. It's not designed as an investment or cryptocurrency for external trading."
        },
        {
          question: "How do I tip creators?",
          answer: "Click the tip icon on any post, reel, or profile. Enter the amount of $BLOOM you want to send and confirm. The creator receives the full tip amount, and tipping is a great way to support your favorite artists."
        }
      ]
    },
    {
      icon: Shield,
      title: "Security & Safety",
      description: "Protect your assets and account",
      faqs: [
        {
          question: "How do I keep my wallet secure?",
          answer: "Never share your private keys or seed phrase with anyone. Always verify you're on the official BloomFeed website. Use a hardware wallet for large amounts. Enable 2FA where possible. Be cautious of phishing attempts and always double-check transaction details before signing."
        },
        {
          question: "What if I get scammed?",
          answer: "Blockchain transactions are permanent and cannot be reversed. Always verify seller authenticity, check NFT metadata, and be cautious of deals that seem too good to be true. Report suspicious activity through our Help Center. We provide guidance but cannot reverse blockchain transactions."
        },
        {
          question: "How does BloomFeed verify collections?",
          answer: "Verified collections have undergone our authentication process. We verify the creator's identity, check for originality, and confirm legitimate ownership. Look for the blue checkmark badge. However, always do your own research before purchasing."
        },
        {
          question: "What should I do if I lose access to my wallet?",
          answer: "BloomFeed cannot recover lost wallets or reset passwords - this is the nature of Web3. Always back up your seed phrase in a secure location. If you lose access, you'll need to use your seed phrase to recover your wallet through your wallet provider."
        }
      ]
    },
    {
      icon: Users,
      title: "Community & Social",
      description: "Engage with the community",
      faqs: [
        {
          question: "How do I follow creators?",
          answer: "Visit any creator's profile and click the 'Follow' button. You'll see their posts, reels, and activities in your feed. Following creators helps you discover new work and stay updated with your favorite artists."
        },
        {
          question: "What are Reels?",
          answer: "Reels are short-form videos (like TikTok) where creators can share behind-the-scenes content, showcase their work, tutorials, or anything creative. Swipe up/down to browse reels. Creators earn $BLOOM tokens when you watch and interact with their reels."
        },
        {
          question: "How do Live Streams work?",
          answer: "Creators can go live to interact with fans in real-time. Watch live streams to see NFT reveals, creation processes, AMAs, or just hang out. Viewers earn $BLOOM for watching and can tip streamers during the broadcast."
        },
        {
          question: "Can I report inappropriate content?",
          answer: "Yes. Click the three dots menu on any post, profile, or NFT and select 'Report'. Choose the reason for reporting and submit. Our moderation team reviews all reports. We have zero tolerance for harassment, scams, or inappropriate content."
        }
      ]
    },
    {
      icon: MessageCircle,
      title: "Technical Support",
      description: "Troubleshooting common issues",
      faqs: [
        {
          question: "Why isn't my transaction going through?",
          answer: "Check that: Your wallet has enough funds for the item plus gas fees, you're on the correct blockchain network, you've approved the transaction in your wallet, and the network isn't congested. Try increasing the gas price if the network is busy."
        },
        {
          question: "My NFT isn't showing up",
          answer: "NFT transactions can take a few minutes to process depending on network congestion. Check the blockchain explorer with your transaction hash. If it's confirmed but still not showing, try refreshing your profile or clearing your browser cache. Contact support if issues persist."
        },
        {
          question: "How do I contact support?",
          answer: "Email support@bloomfeed.io with your issue, wallet address, and relevant transaction hashes. Include screenshots if helpful. Our team typically responds within 24 hours. For urgent security issues, mark your email as 'URGENT - Security'."
        },
        {
          question: "The platform is slow or not loading",
          answer: "Try: Refreshing the page, clearing your browser cache, trying a different browser, checking your internet connection, or disabling browser extensions. If the problem persists, check our status page or Twitter for platform updates."
        }
      ]
    }
  ];

  const filteredCategories = categories.map(category => ({
    ...category,
    faqs: category.faqs.filter(faq => 
      searchQuery.length < 2 || 
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })).filter(category => searchQuery.length < 2 || category.faqs.length > 0);

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="w-16 h-16 gradient-primary rounded-2xl flex items-center justify-center mx-auto mb-6 glow-border">
            <HelpCircle className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 glow-text">
            Help Center
          </h1>
          <p className="text-gray-400 text-lg">
            Find answers to common questions about BloomFeed
          </p>
        </motion.div>

        {/* Mainnet Warning */}
        <div className="mb-8">
          <MainnetWarning />
        </div>

        {/* Getting Started Section - NEW */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold theme-text mb-6">🚀 Getting Started on Mainnet</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <HowToGetStarted />
            <WalletSafetyTips />
          </div>
          <div className="mt-6">
            <TransactionCostInfo />
          </div>
        </div>

        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-12"
        >
          <div className="relative max-w-2xl mx-auto">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
            <Input
              type="text"
              placeholder="Search for help..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 pr-4 py-6 bg-white/5 border-white/10 text-white placeholder:text-gray-500 rounded-2xl text-lg"
            />
          </div>
        </motion.div>

        {/* Categories */}
        <div className="space-y-6">
          {filteredCategories.map((category, categoryIndex) => (
            <motion.div
              key={categoryIndex}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + categoryIndex * 0.1 }}
              className="glass-effect rounded-2xl overflow-hidden"
            >
              <button
                onClick={() => setExpandedCategory(expandedCategory === categoryIndex ? null : categoryIndex)}
                className="w-full p-6 flex items-center justify-between hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-4 text-left">
                  <div className="w-12 h-12 gradient-primary rounded-xl flex items-center justify-center flex-shrink-0">
                    <category.icon className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white mb-1">{category.title}</h2>
                    <p className="text-gray-400 text-sm">{category.description}</p>
                  </div>
                </div>
                {expandedCategory === categoryIndex ? (
                  <ChevronUp className="w-6 h-6 text-gray-400 flex-shrink-0" />
                ) : (
                  <ChevronDown className="w-6 h-6 text-gray-400 flex-shrink-0" />
                )}
              </button>

              {expandedCategory === categoryIndex && (
                <div className="px-6 pb-6 space-y-4">
                  {category.faqs.map((faq, faqIndex) => (
                    <div key={faqIndex} className="bg-white/5 rounded-xl overflow-hidden">
                      <button
                        onClick={() => setExpandedFaq(expandedFaq === `${categoryIndex}-${faqIndex}` ? null : `${categoryIndex}-${faqIndex}`)}
                        className="w-full p-4 flex items-center justify-between text-left hover:bg-white/5 transition-colors"
                      >
                        <h3 className="text-white font-semibold pr-4">{faq.question}</h3>
                        {expandedFaq === `${categoryIndex}-${faqIndex}` ? (
                          <ChevronUp className="w-5 h-5 text-gray-400 flex-shrink-0" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0" />
                        )}
                      </button>
                      {expandedFaq === `${categoryIndex}-${faqIndex}` && (
                        <div className="px-4 pb-4">
                          <p className="text-gray-300 leading-relaxed">{faq.answer}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          ))}
        </div>

        {/* Still Need Help */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-12 glass-effect rounded-2xl p-8 text-center"
        >
          <h2 className="text-2xl font-bold text-white mb-4">Still Need Help?</h2>
          <p className="text-gray-300 mb-6">
            Can't find what you're looking for? Our support team is here to help.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <a
              href="mailto:support@bloomfeed.io"
              className="px-6 py-3 gradient-primary rounded-xl font-semibold hover:opacity-90 transition-opacity"
            >
              Email Support
            </a>
            <button className="px-6 py-3 border-2 border-white/20 rounded-xl font-semibold text-white hover:bg-white/5 transition-all">
              Join Discord
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
