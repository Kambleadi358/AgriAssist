import React, { createContext, useContext, useState } from 'react'

export type Lang = 'en' | 'mr'

interface LangCtx {
  lang: Lang
  toggle: () => void
  t: (en: string, mr: string) => string
}

const LangContext = createContext<LangCtx>({
  lang: 'en',
  toggle: () => {},
  t: (en) => en,
})

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>('en')
  const toggle = () => setLang(l => l === 'en' ? 'mr' : 'en')
  const t = (en: string, mr: string) => lang === 'en' ? en : mr
  return (
    <LangContext.Provider value={{ lang, toggle, t }}>
      <div className={lang === 'mr' ? 'lang-mr' : ''}>
        {children}
      </div>
    </LangContext.Provider>
  )
}

export function useLang() { return useContext(LangContext) }
