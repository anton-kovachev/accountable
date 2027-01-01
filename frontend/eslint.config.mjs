import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

// Dependencies point inwards only: each layer lists the layers it must not import.
const forbiddenLayers = {
  domain: ["application", "infrastructure", "presentation", "app"],
  application: ["infrastructure", "presentation", "app"],
  infrastructure: ["presentation", "app"],
  presentation: ["infrastructure", "app"],
};

const zones = Object.entries(forbiddenLayers).flatMap(([layer, others]) =>
  others.map((other) => ({
    target: `./src/${layer}`,
    from: `./src/${other}`,
    message: `The ${layer} layer must not import the ${other} layer.`,
  })),
);

// Only the composition root connects the infrastructure to the rest.
zones.push({
  target: ["./src/app/!(providers.tsx)", "./src/app/*/**/*"],
  from: "./src/infrastructure",
  message: "Only app/providers.tsx imports the infrastructure layer.",
});

const config = [
  { ignores: [".next/**", ".next-e2e/**", "next-env.d.ts"] },
  ...nextCoreWebVitals,
  ...nextTypeScript,
  {
    files: ["src/**/*.{ts,tsx}"],
    settings: { "import/resolver": { typescript: { project: "./tsconfig.json" } } },
    rules: { "import/no-restricted-paths": ["error", { basePath: import.meta.dirname, zones }] },
  },
  {
    files: ["src/domain/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: ["react", "react-*", "next", "next/*", "@tanstack/*"] },
      ],
    },
  },
  {
    files: ["src/domain/**", "src/application/**", "src/presentation/**"],
    rules: {
      "no-restricted-globals": [
        "error",
        { name: "fetch", message: "Requests belong in the infrastructure layer." },
      ],
    },
  },
];

export default config;
