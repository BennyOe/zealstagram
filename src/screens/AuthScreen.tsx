import { motion } from "motion/react";

export function AuthScreen({
  isLogin,
  setIsLogin,
  name,
  setName,
  email,
  setEmail,
  password,
  setPassword,
  handleAuth,
  error,
  setError,
}: any) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md frosted-panel p-10"
      >
        <div className="text-center mb-10">
          <h1 className="text-4xl font-black tracking-tighter text-accent">
            ZEAL<span className="font-script text-secondary text-xl lowercase ml-0.5">stagram</span>
          </h1>
        </div>

        <form onSubmit={handleAuth} className="space-y-6">
          {error && (
            <div className="rounded-xl border border-secondary/30 bg-secondary/15 px-4 py-3 text-xs font-bold text-secondary">
              {error}
            </div>
          )}
          {!isLogin && (
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-4">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-6 py-4 focus:outline-none focus:border-accent/50 transition-colors"
                placeholder="Alex Zeal"
                required
              />
            </div>
          )}
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-4">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-6 py-4 focus:outline-none focus:border-accent/50 transition-colors"
              placeholder="alex@zeal.com"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-4">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-6 py-4 focus:outline-none focus:border-accent/50 transition-colors"
              placeholder="••••••••"
              required
            />
          </div>

          <button type="submit" className="w-full btn-primary py-4 text-lg mt-4">
            {isLogin ? "Sign In" : "Create Account"}
          </button>
        </form>

        <div className="mt-8 text-center">
          <button
            onClick={() => {
              setError(null);
              setIsLogin(!isLogin);
            }}
            className="text-white/40 hover:text-accent text-xs transition-colors"
          >
            {isLogin ? "Don't have an account? Join ZEALstagram" : "Already a member? Sign in"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
