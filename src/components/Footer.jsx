
import React from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Twitter, MessageCircle, Github, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    marketplace: [
      { name: "Explore NFTs", path: createPageUrl("Marketplace") },
      { name: "Collections", path: createPageUrl("ManageCollections") },
      { name: "Live Streams", path: createPageUrl("Live") },
      { name: "Reels", path: createPageUrl("Reels") },
    ],
    community: [
      { name: "Feed", path: createPageUrl("Explore") },
      { name: "Profile", path: createPageUrl("Profile") },
      { name: "Create", path: createPageUrl("Create") },
      { name: "Rankings", path: createPageUrl("Marketplace") },
    ],
    resources: [
      { name: "Help Center", path: createPageUrl("HelpCenter") },
      { name: "About Us", path: createPageUrl("AboutUs") },
      { name: "Blog", path: createPageUrl("Blog") }, // Changed from "#" to createPageUrl("Blog")
    ],
    company: [
      { name: "About Us", path: createPageUrl("AboutUs") },
      { name: "Careers", path: "#" },
      { name: "Privacy Policy", path: createPageUrl("PrivacyPolicy") },
      { name: "Terms of Service", path: createPageUrl("TermsOfService") },
    ],
  };

  const socialLinks = [
    { icon: Twitter, href: "https://x.com/BloomFeed44114", label: "Twitter" },
    { icon: MessageCircle, href: "#", label: "Discord" },
    { icon: Github, href: "https://github.com/base44dev/bloom-feed-87c279fe", label: "GitHub" },
    { icon: Mail, href: "feedbloom26@gmail.com", label: "Email" },
  ];

  return (
    <footer className="bg-[#0A0B0D] border-t border-white/10 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Main Footer Content */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 mb-12">
          {/* Brand Section */}
          <div className="col-span-2 md:col-span-4 lg:col-span-1">
            <Link to={createPageUrl("Marketplace")} className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 gradient-primary rounded-xl flex items-center justify-center glow-border">
                <span className="text-white font-bold text-xl">B</span>
              </div>
              <span className="text-2xl font-bold text-white glow-text">
                BloomFeed
              </span>
            </Link>
            <p className="text-gray-400 text-sm mb-4">
              The futuristic Web3 NFT marketplace and social media platform.
            </p>
            {/* Social Links */}
            <div className="flex gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-all"
                  aria-label={social.label}
                >
                  <social.icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Marketplace Links */}
          <div>
            <h3 className="text-white font-semibold mb-4">Marketplace</h3>
            <ul className="space-y-3">
              {footerLinks.marketplace.map((link) => (
                <li key={link.name}>
                  <Link
                    to={link.path}
                    className="text-gray-400 hover:text-white transition-colors text-sm"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Community Links */}
          <div>
            <h3 className="text-white font-semibold mb-4">Community</h3>
            <ul className="space-y-3">
              {footerLinks.community.map((link) => (
                <li key={link.name}>
                  <Link
                    to={link.path}
                    className="text-gray-400 hover:text-white transition-colors text-sm"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources Links */}
          <div>
            <h3 className="text-white font-semibold mb-4">Resources</h3>
            <ul className="space-y-3">
              {footerLinks.resources.map((link) => (
                <li key={link.name}>
                  {link.path.startsWith("#") ? (
                    <a
                      href={link.path}
                      className="text-gray-400 hover:text-white transition-colors text-sm"
                    >
                      {link.name}
                    </a>
                  ) : (
                    <Link
                      to={link.path}
                      className="text-gray-400 hover:text-white transition-colors text-sm"
                    >
                      {link.name}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Company Links */}
          <div>
            <h3 className="text-white font-semibold mb-4">Company</h3>
            <ul className="space-y-3">
              {footerLinks.company.map((link) => (
                <li key={link.name}>
                  {link.path.startsWith("#") ? (
                    <a
                      href={link.path}
                      className="text-gray-400 hover:text-white transition-colors text-sm"
                    >
                      {link.name}
                    </a>
                  ) : (
                    <Link
                      to={link.path}
                      className="text-gray-400 hover:text-white transition-colors text-sm"
                    >
                      {link.name}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Newsletter Section */}
        <div className="glass-effect rounded-2xl p-6 mb-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-center md:text-left">
              <h3 className="text-white font-bold text-xl mb-2">Stay in the loop</h3>
              <p className="text-gray-400 text-sm">
                Join our mailing list to stay updated with new features and drops.
              </p>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <Input
                type="email"
                placeholder="Enter your email"
                className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus-visible:ring-purple-500 w-full md:w-64"
              />
              <Button className="gradient-primary text-white font-semibold whitespace-nowrap hover:opacity-90 transition-opacity">
                Subscribe
              </Button>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-gray-400 text-sm text-center md:text-left">
            © {currentYear} BloomFeed. All rights reserved.
          </p>
          <div className="flex gap-6">
            <Link to={createPageUrl("PrivacyPolicy")} className="text-gray-400 hover:text-white text-sm transition-colors">
              Privacy Policy
            </Link>
            <Link to={createPageUrl("TermsOfService")} className="text-gray-400 hover:text-white text-sm transition-colors">
              Terms of Service
            </Link>
            <a href="#" className="text-gray-400 hover:text-white text-sm transition-colors">
              Cookie Policy
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
