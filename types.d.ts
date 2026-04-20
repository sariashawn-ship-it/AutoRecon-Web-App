
import 'express-session';

declare module 'express-session' {
  interface SessionData {
    user: any;
    lang: string;
    messages: [string, string][];
  }
}

declare global {
  namespace Express {
    interface Request {
      session: import('express-session').Session & Partial<import('express-session').SessionData>;
    }
  }
}
