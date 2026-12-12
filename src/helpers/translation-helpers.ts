import translateGoogle from 'google-translate-api-x';

export async function translateTo(
  text: string,
  translateToLanguage: string,
  translatorEngine: string,
): Promise<{ text: string; error: boolean }> {
  const errorText =
    // TODO: Need to support i18n
    'FERDIUM ERROR: An error occurred. Please select less text to translate or try again later.';

  if (!translatorEngine) {
    return { text: errorText, error: true };
  }

  return translateGoogle(text, {
    to: translateToLanguage,
    autoCorrect: true,
  })
    .then(res => ({ text: res.text, error: false }))
    .catch(() => ({ text: errorText, error: true }));
}
