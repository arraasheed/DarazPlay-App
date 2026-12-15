<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetDefaultLanguage
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle($request, Closure $next)
    {
        $supported = ['en', 'bn', 'es', 'pt_BR'];

        if (auth('api')->check() && in_array(auth('api')->user()->language, $supported, true)) {
            app()->setLocale(auth('api')->user()->language);
        } elseif (auth()->check() && in_array(auth()->user()->language ?? null, $supported, true)) {
            // Admin panel: locale follows the signed-in admin's own language
            // preference, independent of the player frontend language.
            app()->setLocale(auth()->user()->language);
        }

        return $next($request);
    }
}
