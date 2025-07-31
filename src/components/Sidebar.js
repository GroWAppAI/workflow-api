'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, 
  GitBranch, 
  Workflow, 
  TrendingUp,
  Users,
  Settings,
  Zap,
  Shield,
  HelpCircle
} from 'lucide-react';

const navigationItems = [
  {
    name: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    description: 'Overview and metrics'
  },
  {
    name: 'Projects',
    href: '/projects',
    icon: GitBranch,
    description: 'Project management'
  },
  {
    name: 'Workflows',
    href: '/workflows',
    icon: Workflow,
    description: 'Workflow automation'
  },
  {
    name: 'Analytics',
    href: '#',
    icon: TrendingUp,
    description: 'Performance insights',
    disabled: true
  },
  {
    name: 'Team',
    href: '#',
    icon: Users,
    description: 'Team management',
    disabled: true
  },
  {
    name: 'Integrations',
    href: '#',
    icon: Zap,
    description: 'API integrations',
    disabled: true
  },
  {
    name: 'Settings',
    href: '#',
    icon: Settings,
    description: 'System settings',
    disabled: true
  }
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <div className="w-64 bg-dark-surface border-r border-gray-800 flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-gray-800">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-lg flex items-center justify-center">
            <Workflow className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">GetApp</h1>
            <p className="text-xs text-gray-400">Workflow Dashboard</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-2">
        {navigationItems.map((item) => {
          const isActive = pathname === item.href;
          const isDisabled = item.disabled;
          
          if (isDisabled) {
            return (
              <div
                key={item.name}
                className="flex items-center space-x-3 px-3 py-2 rounded-lg text-gray-500 cursor-not-allowed"
                title={`${item.description} (Coming Soon)`}
              >
                <item.icon className="w-5 h-5" />
                <div className="flex-1">
                  <div className="text-sm font-medium">{item.name}</div>
                  <div className="text-xs opacity-75">Coming Soon</div>
                </div>
              </div>
            );
          }

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`nav-item ${
                isActive 
                  ? 'bg-primary-500/20 text-primary-400 border-primary-500/30' 
                  : 'text-gray-300 hover:text-white hover:bg-gray-800/50'
              }`}
            >
              <item.icon className="w-5 h-5" />
              <div className="flex-1">
                <div className="text-sm font-medium">{item.name}</div>
                <div className="text-xs opacity-75">{item.description}</div>
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-800">
        <div className="flex items-center space-x-3 text-gray-400">
          <Shield className="w-4 h-4" />
          <div className="text-xs">
            <div className="font-medium">System Status</div>
            <div className="text-green-400">All systems operational</div>
          </div>
        </div>
        
        <div className="mt-3 pt-3 border-t border-gray-800">
          <button className="flex items-center space-x-2 text-xs text-gray-400 hover:text-gray-300 w-full">
            <HelpCircle className="w-4 h-4" />
            <span>Help & Support</span>
          </button>
        </div>
      </div>
    </div>
  );
} 