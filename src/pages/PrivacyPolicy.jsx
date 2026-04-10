import React from "react";
import { motion } from "framer-motion";
import { ShieldCheck, Lock, Eye } from "lucide-react";

export default function PrivacyPolicy() {
  const sections = [
    {
      title: "1. Information We Collect",
      content: "BloomFeed collects minimal information to provide our services. This includes: (a) Wallet addresses when you connect your Web3 wallet; (b) On-chain transaction data that is publicly available on the blockchain; (c) Content you create, upload, or share on the platform; (d) Usage data such as pages visited, features used, and interaction patterns; (e) Optional profile information you choose to provide (name, bio, avatar, banner image)."
    },
    {
      title: "2. How We Use Your Information",
      content: "We use collected information to: (a) Provide, maintain, and improve our services; (b) Display your NFTs, collections, and activity; (c) Process transactions and interactions on the platform; (d) Personalize your experience and content recommendations; (e) Detect and prevent fraud, abuse, and security threats; (f) Communicate important platform updates; (g) Analyze platform usage to improve features; (h) Comply with legal obligations."
    },
    {
      title: "3. Blockchain and Public Data",
      content: "BloomFeed operates on public blockchain networks. All blockchain transactions, including NFT purchases, sales, transfers, and smart contract interactions, are permanently recorded on the blockchain and are publicly accessible. This data cannot be deleted or modified by BloomFeed or any party."
    },
    {
      title: "4. Wallet Connection and Security",
      content: "BloomFeed does not have access to your private keys or seed phrases. We never store or transmit your wallet credentials. You are solely responsible for maintaining the security of your wallet. We use industry-standard security measures to protect our platform, but cannot guarantee absolute security."
    },
    {
      title: "5. Cookies and Tracking",
      content: "We use cookies and similar technologies to enhance your experience, remember preferences, and analyze platform usage. You can control cookie settings through your browser. Essential cookies required for platform functionality cannot be disabled without affecting your ability to use BloomFeed."
    },
    {
      title: "6. Third-Party Services",
      content: "BloomFeed integrates with third-party services including: (a) Web3 wallet providers (MetaMask, Phantom, etc.); (b) Blockchain networks (Solana, Ethereum, Polygon); (c) Analytics services; (d) Cloud storage for media files. These services have their own privacy policies and data handling practices."
    },
    {
      title: "7. Data Sharing and Disclosure",
      content: "We do not sell your personal information. We may share data with: (a) Service providers who assist in platform operations; (b) Law enforcement when required by law; (c) Other users as part of public platform features (posts, profiles, NFT listings); (d) Analytics providers in aggregated, anonymized form."
    },
    {
      title: "8. $BLOOM Token and Rewards",
      content: "Your $BLOOM token balance and transaction history are tracked on our platform. This information may be visible to other users depending on your privacy settings. Token rewards and distributions are recorded and may be used for platform analytics."
    },
    {
      title: "9. Content and Intellectual Property",
      content: "Content you upload to BloomFeed is associated with your wallet address. You retain ownership of your content, but it may be visible to other users depending on your sharing settings. We may cache or store copies of your content to improve platform performance."
    },
    {
      title: "10. Children's Privacy",
      content: "BloomFeed is not intended for users under 18 years of age. We do not knowingly collect information from children. If we become aware that a child has provided us with personal information, we will take steps to delete such information and terminate the account."
    },
    {
      title: "11. International Data Transfers",
      content: "BloomFeed operates globally. Your information may be transferred to and processed in countries other than your country of residence. We take appropriate safeguards to ensure your data is protected in accordance with this Privacy Policy."
    },
    {
      title: "12. Your Rights and Choices",
      content: "You have the right to: (a) Access your personal information; (b) Correct inaccurate data; (c) Request deletion of your account (note: blockchain data cannot be deleted); (d) Opt-out of marketing communications; (e) Export your data; (f) Object to certain data processing activities."
    },
    {
      title: "13. Data Retention",
      content: "We retain your information for as long as your account is active or as needed to provide services. Account data may be retained after deletion for legal compliance, fraud prevention, or dispute resolution. Blockchain data is permanent and cannot be deleted."
    },
    {
      title: "14. Changes to Privacy Policy",
      content: "We may update this Privacy Policy periodically. We will notify users of significant changes through platform announcements or email. Your continued use of BloomFeed after changes constitutes acceptance of the updated policy."
    },
    {
      title: "15. Contact Us",
      content: "For privacy-related questions, concerns, or requests, please contact our privacy team at privacy@bloomfeed.io or through our Help Center. We are committed to addressing your privacy concerns promptly and transparently."
    }
  ];

  return (
    <div className="min-h-screen bg-[#0A0B0D] py-12 px-4 md:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="w-16 h-16 gradient-primary rounded-2xl flex items-center justify-center mx-auto mb-6 glow-border">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 glow-text">
            Privacy Policy
          </h1>
          <p className="text-gray-400 text-lg">
            Last Updated: January 2025
          </p>
        </motion.div>

        {/* Introduction */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-effect rounded-2xl p-6 md:p-8 mb-8"
        >
          <p className="text-white leading-relaxed mb-4">
            At BloomFeed, we are committed to protecting your privacy and being transparent about how we handle your data. 
            This Privacy Policy explains what information we collect, how we use it, and your rights regarding your personal information.
          </p>
          <p className="text-gray-300 leading-relaxed">
            As a Web3 platform, BloomFeed operates on blockchain technology, which means certain data is inherently public 
            and permanent. We've designed our platform to minimize data collection while providing an exceptional user experience.
          </p>
        </motion.div>

        {/* Sections */}
        <div className="space-y-6">
          {sections.map((section, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.05 }}
              className="glass-effect rounded-xl p-6 md:p-8"
            >
              <h2 className="text-xl md:text-2xl font-bold text-white mb-4">
                {section.title}
              </h2>
              <p className="text-gray-300 leading-relaxed">
                {section.content}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Important Notes */}
        <div className="mt-12 grid md:grid-cols-2 gap-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="glass-effect rounded-xl p-6 border-l-4 border-purple-500"
          >
            <div className="flex gap-3">
              <Lock className="w-6 h-6 text-purple-400 flex-shrink-0 mt-1" />
              <div>
                <h3 className="text-white font-semibold mb-2">Security First</h3>
                <p className="text-gray-300 text-sm leading-relaxed">
                  We implement industry-standard security measures to protect your data. 
                  However, no system is 100% secure. Always protect your wallet and private keys.
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="glass-effect rounded-xl p-6 border-l-4 border-blue-500"
          >
            <div className="flex gap-3">
              <Eye className="w-6 h-6 text-blue-400 flex-shrink-0 mt-1" />
              <div>
                <h3 className="text-white font-semibold mb-2">Transparency</h3>
                <p className="text-gray-300 text-sm leading-relaxed">
                  We believe in transparency. For questions about our privacy practices, 
                  contact privacy@bloomfeed.io.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}