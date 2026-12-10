import AppConfig from '../../config/AppConfig';



/**
 * Builds the beginning of a log line.
 * @param icon The icon telling the level of the log.
 * @returns The prefix of the log line, dated at the moment it is logged.
 */
function buildPrefix(icon: string): string {
    /* The date is read at each call: computed once, every line would carry the time the server started */
    return ` [${icon}] ${AppConfig.app_name} - ${new Date().toISOString()} |`;
}



/**
 * Logger function to log messages based on the environment level.
 * @description
 * - If APP_ENV is 0, no logs will be displayed.
 * - If APP_ENV is 1, only error logs will be displayed.
 * - If APP_ENV is 2, warning and error logs will be displayed.
 * - If APP_ENV is 3, success, warning and error logs will be displayed.
 * - If APP_ENV is 4, info, success, warning and error logs will be displayed.
 * - If APP_ENV is 5, debug, info, success, warning and error logs will be displayed.
 * @param args elements to log
 */
export function error(...args: any[]) {
    if (!AppConfig.app_env.includes('silent')) {
        console.error(buildPrefix('❌'), ...args);
    }
}

/**
 * Logger function to log messages based on the environment level.
 * @description
 * - If APP_ENV is 0, no logs will be displayed.
 * - If APP_ENV is 1, only error logs will be displayed.
 * - If APP_ENV is 2, warning and error logs will be displayed.
 * - If APP_ENV is 3, success, warning and error logs will be displayed.
 * - If APP_ENV is 4, info, success, warning and error logs will be displayed.
 * - If APP_ENV is 5, debug, info, success, warning and error logs will be displayed.
 * @param args elements to log
 */
export function warning(...args: any[]) {
    if (!AppConfig.app_env.includes('silent')) {
        console.warn(buildPrefix('⚠️'), ...args);
    }
}

/**
 * Logger function to log messages based on the environment level.
 * @description
 * - If APP_ENV is 0, no logs will be displayed.
 * - If APP_ENV is 1, only error logs will be displayed.
 * - If APP_ENV is 2, warning and error logs will be displayed.
 * - If APP_ENV is 3, success, warning and error logs will be displayed.
 * - If APP_ENV is 4, info, success, warning and error logs will be displayed.
 * - If APP_ENV is 5, debug, info, success, warning and error logs will be displayed.
 * @param args elements to log
 */
export function success(...args: any[]) {
    if (!AppConfig.app_env.includes('silent')) {
        console.log(buildPrefix('✅'), ...args);
    }
}

/**
 * Logger function to log messages based on the environment level.
 * @description
 * - If APP_ENV is 0, no logs will be displayed.
 * - If APP_ENV is 1, only error logs will be displayed.
 * - If APP_ENV is 2, warning and error logs will be displayed.
 * - If APP_ENV is 3, success, warning and error logs will be displayed.
 * - If APP_ENV is 4, info, success, warning and error logs will be displayed.
 * - If APP_ENV is 5, debug, info, success, warning and error logs will be displayed.
 * @param args elements to log
 */
export function info(...args: any[]) {
    if (!AppConfig.app_env.includes('silent')) {
        console.info(buildPrefix('❕'), ...args);
    }
}

/**
 * Logger function to log messages based on the environment level.
 * @description
 * - If APP_ENV is 0, no logs will be displayed.
 * - If APP_ENV is 1, only error logs will be displayed.
 * - If APP_ENV is 2, warning and error logs will be displayed.
 * - If APP_ENV is 3, success, warning and error logs will be displayed.
 * - If APP_ENV is 4, info, success, warning and error logs will be displayed.
 * - If APP_ENV is 5, debug, info, success, warning and error logs will be displayed.
 * @param args elements to log
 */
export function debug(...args: any[]) {
    if (!AppConfig.app_env.includes('silent') && AppConfig.app_env.includes('dev')) {
        console.debug(buildPrefix('🐛'), ...args);
    }
}
