import React from "react";
import { motion } from "framer-motion";
import { FileText, Shield, Scale } from "lucide-react";

export default function TermsOfService() {
  const sections = [
    {
      title: "1. Acceptance of Terms",
      content: "By accessing and using BloomFeed, you agree to be bound by these Terms of Service and all applicable laws and regulations. If you do not agree with any of these terms, you are prohibited from using this platform."
    },
    {
      title: "2. Platform Description",
      content: "BloomFeed is a Web3 NFT marketplace and social media platform that enables users to discover, create, buy, sell, and trade digital assets (NFTs) on various blockchain networks including Solana, Ethereum, and Polygon."
    },
    {
      title: "3. User Accounts and Wallet Connection",
      content: "To access certain features, you must connect a compatible Web3 wallet. You are responsible for maintaining the security of your wallet and private keys. BloomFeed does not have access to or control over your wallet or assets."
    },
    {
      title: "4. NFT Transactions",
      content: "All NFT transactions on BloomFeed are executed via smart contracts on the blockchain. Transactions are final and irreversible. BloomFeed does not custody, own, or control any NFTs or cryptocurrencies transferred through the platform."
    },
    {
      title: "5. Content Creation and Ownership",
      content: "Users retain ownership of content they create and upload. By posting content, you grant BloomFeed a worldwide, non-exclusive license to display, distribute, and promote your content on the platform. You must have the legal right to all content you upload."
    },
    {
      title: "6. $BLOOM Token",
      content: "The $BLOOM token is the native utility token of BloomFeed. It is used for rewards, tipping, and platform engagement. $BLOOM tokens have no monetary value outside the platform and are not securities or investment instruments."
    },
    {
      title: "7. Prohibited Activities",
      content: "Users may not: (a) Upload illegal, infringing, or harmful content; (b) Manipulate prices or engage in market manipulation; (c) Use bots or automated systems without permission; (d) Impersonate others; (e) Violate intellectual property rights; (f) Engage in money laundering or fraud."
    },
    {
      title: "8. Fees and Gas Costs",
      content: "BloomFeed may charge platform fees for certain transactions. Users are responsible for blockchain gas fees. All fees are clearly disclosed before transactions are completed."
    },
    {
      title: "9. Intellectual Property",
      content: "The BloomFeed platform, including its design, code, logos, and trademarks, is owned by BloomFeed and protected by intellectual property laws. Users may not copy, modify, or distribute platform elements without permission."
    },
    {
      title: "10. Dispute Resolution",
      content: "Disputes between users regarding NFT transactions should be resolved directly. BloomFeed may provide information to assist but is not responsible for resolving transaction disputes. For platform-related disputes, users agree to attempt good-faith negotiations before pursuing legal action."
    },
    {
      title: "11. Limitation of Liability",
      content: "BloomFeed is provided 'as is' without warranties. We are not liable for: (a) Lost or stolen NFTs or cryptocurrencies; (b) Smart contract bugs or exploits; (c) Blockchain network issues; (d) User errors or negligence; (e) Third-party actions; (f) Market value fluctuations."
    },
    {
      title: "12. Indemnification",
      content: "Users agree to indemnify and hold harmless BloomFeed, its officers, employees, and affiliates from any claims, damages, or expenses arising from their use of the platform or violation of these terms."
    },
    {
      title: "13. Platform Modifications",
      content: "BloomFeed reserves the right to modify, suspend, or discontinue any aspect of the platform at any time without prior notice. We may also update these Terms of Service with notice to users."
    },
    {
      title: "14. Account Termination",
      content: "BloomFeed may suspend or terminate user accounts for violations of these terms, illegal activity, or at our discretion. Users may delete their accounts at any time, though blockchain transactions remain permanent."
    },
    {
      title: "15. Governing Law",
      content: "These Terms are governed by applicable international laws and regulations regarding blockchain technology and digital assets. Users agree to comply with all local laws in their jurisdiction."
    },
    {
      title: "16. Contact Information",
      content: "For questions about these Terms of Service, please contact us at legal@bloomfeed.io or through our Help Center."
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
            <Scale className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 glow-text">
            Terms of Service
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
          <p className="text-white leading-relaxed">
            Welcome to BloomFeed! These Terms of Service ("Terms") govern your access to and use of the BloomFeed platform, 
            website, and services. Please read these Terms carefully before using our platform. By using BloomFeed, 
            you acknowledge that you have read, understood, and agree to be bound by these Terms.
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
              <h2 className="text-xl md:text-2xl font-bold text-white mb-4 flex items-center gap-3">
                <div className="w-8 h-8 gradient-secondary rounded-lg flex items-center justify-center text-sm">
                  {index + 1}
                </div>
                {section.title}
              </h2>
              <p className="text-gray-300 leading-relaxed">
                {section.content}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Footer Note */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-12 glass-effect rounded-xl p-6 border-l-4 border-purple-500"
        >
          <div className="flex gap-3">
            <Shield className="w-6 h-6 text-purple-400 flex-shrink-0 mt-1" />
            <div>
              <h3 className="text-white font-semibold mb-2">Important Notice</h3>
              <p className="text-gray-300 text-sm leading-relaxed">
                These Terms of Service constitute a legally binding agreement between you and BloomFeed. 
                If you have any questions or concerns about these terms, please contact our legal team 
                at legal@bloomfeed.io before using the platform.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}