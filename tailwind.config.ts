import plugin from "tailwindcss/plugin"
import { TABLET_QUERY } from "./lib/tablet"
import type { Config } from "tailwindcss";

const config: Config = {
    darkMode: ["class"],
  content: {
    relative: true,
    files: [
      "./pages/**/*.{js,ts,jsx,tsx,mdx}",
      "./components/**/*.{js,ts,jsx,tsx,mdx}",
      "./app/**/*.{js,ts,jsx,tsx,mdx}",
      "./*.{js,ts,jsx,tsx,mdx}",
    ],
  },
  theme: {
  	extend: {
  		screens: {
  			'logo': '1048px',
  			'burger': '948px',
		},
		fontFamily: {
			'vt323': ['var(--font-vt323)'],
			'dancing': ['var(--font-dancing-script)', 'cursive'],
		},
  		colors: {
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			},
  			sidebar: {
  				DEFAULT: 'hsl(var(--sidebar-background))',
  				foreground: 'hsl(var(--sidebar-foreground))',
  				primary: 'hsl(var(--sidebar-primary))',
  				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
  				accent: 'hsl(var(--sidebar-accent))',
  				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
  				border: 'hsl(var(--sidebar-border))',
  				ring: 'hsl(var(--sidebar-ring))'
  			}
  		},
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		},
  		keyframes: {
  			'accordion-down': {
  				from: {
  					height: '0'
  				},
  				to: {
  					height: 'var(--radix-accordion-content-height)'
  				}
  			},
  			'accordion-up': {
  				from: {
  					height: 'var(--radix-accordion-content-height)'
  				},
  				to: {
  					height: '0'
  				}
  			},
  			'stats-marquee': {
  				'0%': { transform: 'translateX(0)' },
  				'100%': { transform: 'translateX(-50%)' }
  			},
  			'marquee-left': {
  				'0%': { transform: 'translateX(0)' },
  				'100%': { transform: 'translateX(-50%)' }
  			},
  			'marquee-right': {
  				'0%': { transform: 'translateX(-50%)' },
  				'100%': { transform: 'translateX(0)' }
  			},
  			'grile-wrong-shake': {
  				'0%, 100%': { transform: 'translateX(0)' },
  				'15%': { transform: 'translateX(-7px)' },
  				'30%': { transform: 'translateX(7px)' },
  				'45%': { transform: 'translateX(-5px)' },
  				'60%': { transform: 'translateX(5px)' },
  				'75%': { transform: 'translateX(-3px)' },
  				'90%': { transform: 'translateX(3px)' }
  			},
  			'nudge-pop': {
  				'0%': { transform: 'scale(0.4) translateY(10px)', opacity: '0' },
  				'70%': { transform: 'scale(1.1) translateY(-2px)', opacity: '1' },
  				'100%': { transform: 'scale(1) translateY(0)', opacity: '1' }
  			},
  			'nudge-bounce': {
  				'0%, 100%': { transform: 'translateY(0)' },
  				'50%': { transform: 'translateY(-8px)' }
  			}
  		},
  		animation: {
  			'accordion-down': 'accordion-down 0.2s ease-out',
  			'accordion-up': 'accordion-up 0.2s ease-out',
  			'stats-marquee': 'stats-marquee 50s linear infinite',
  			'marquee-left': 'marquee-left 36s linear infinite',
  			'marquee-right': 'marquee-right 36s linear infinite',
    			'grile-wrong-shake': 'grile-wrong-shake 0.48s ease-in-out both',
  			'nudge-pop': 'nudge-pop 0.42s cubic-bezier(0.22, 1.2, 0.36, 1) both',
  			'nudge-bounce': 'nudge-bounce 0.9s ease-in-out 0.42s infinite'
  		}
  	}
  },
  plugins: [
    require("tailwindcss-animate"),
    plugin(({ addVariant }) => {
      // Keep tablet overrides ahead of overlapping sm/lg/xl utilities in the cascade.
      addVariant("tablet", `@media ${TABLET_QUERY} { html & }`)
    }),
  ],
};
export default config;
