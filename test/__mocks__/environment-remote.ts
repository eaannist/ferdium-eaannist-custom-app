export const userDataPath = (...segments: string[]): string => {
  const base = '/tmp/ferdium-test-userdata';
  return segments.length > 0 ? `${base}/${segments.join('/')}` : base;
};

export const ferdiumVersion = '0.0.0-test';
