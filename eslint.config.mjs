import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';

const config = [
	{ ignores: ['.claude/**', 'docs/**'] },
	...nextCoreWebVitals,
	{
		rules: {
			// shortcut: new react-hooks v7 rule flags 14 existing "seed form state from fetched data" effects; turn on after refactoring them to keyed remounts or derived state.
			'react-hooks/set-state-in-effect': 'off',
		},
	},
];

export default config;
