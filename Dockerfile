# Forge production image.
# Base = Microsoft Playwright image: chromium + ALL system deps preinstalled and
# version-matched to the `playwright` npm package (1.61.1), plus Node.js. The swarm's
# vision pipeline (W2 tournament / W5 critic) launches headless chromium in-process,
# so the runtime MUST carry those libs — a plain node image would 1x1-fallback every shot.
FROM mcr.microsoft.com/playwright:v1.61.1-jammy

WORKDIR /app

# NEXT_PUBLIC_* are inlined into the client bundle at build time, so they must be
# present during `next build`. These are public values (URL + anon key), not secrets.
# Railway passes matching service variables as --build-arg automatically.
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY

# Install deps first (cached layer). Keep devDeps — typescript/tailwind run at build.
COPY package.json package-lock.json* ./
# Browsers already live in the image; don't let the npm postinstall re-download them.
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
# Railway injects the NODE_ENV=production service variable into the build env, which makes
# npm omit devDependencies — and npm's rule is "omit wins over include", so even
# `--include=dev` loses. Override NODE_ENV for THIS command only so devDeps (typescript,
# @types/*, tailwind) that `next build`'s type-check needs are installed. `next build`
# still produces a production build (it sets its own NODE_ENV internally).
RUN NODE_ENV=development npm ci --include=dev

# Build the app.
COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

# Bind 0.0.0.0 on Railway's injected $PORT.
CMD ["sh", "-c", "npx next start -p ${PORT:-3000} -H 0.0.0.0"]
