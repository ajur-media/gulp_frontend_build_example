/**
 * Начиная с этой версии мы используем наиболее отлаженную конфигурацию системы сборки GULP
 * @version FAE '2025-07-25'
 *
 * Для минификации JS пробовали 3 пакета:
 * - gulp-minify - выдает ошибку с .replace()
 * - gulp-uglify - не поддерживает ES6, есть `gulp-uglify-es`, но "terser is the new 'uglify-es'. uglify-es is no longer maintained."
 * - gulp-terser - вроде бы делает всё что нам нужно! (https://kontext.tech/article/715/gulpuglifyerror-unable-to-minify-javascript)
 */
'use strict';

const gulp = require('gulp');
const browserSync = require('browser-sync');
const gulpif = require('gulp-if');
const gutil = require('gulp-util');
const htmlmin = require('gulp-htmlmin');
const fileinclude = require('gulp-file-include');
const uglify = require("gulp-terser");
const sass = require('gulp-sass')(require('sass'));
const autoprefixer = require('gulp-autoprefixer');
const cleanCSS = require('gulp-clean-css'); // альтернатива - https://www.npmjs.com/package/gulp-cssmin, отличия не ясны
const concat = require('gulp-concat');
const rename = require('gulp-rename');
const googleWebFonts = require('gulp-google-webfonts');
// const replace = require("gulp-replace"); // замена подстрок в файлах регулярками, не используем в FAE

const argv = require('minimist')(process.argv.slice(2));

// Configuration
const configuration = {
    is_production: argv.production || 'false',
    public: './public',
    paths: {
        html: {
            src: './source/index.html',
            dest: './public/',
        },
        images: {
            src: [
                'source/images/**/*.{jpg,png,svg,ico}'
            ],
            dest: './public/images/'
        },
        js: {
            src: './source/js/*.js',
            dest: './public/',
        },
        jquery: {
            src: './source/_jquery-3.6.0.min.js',
            dest: './public/',
        },
        css: {
            src: './source/scss/*.scss',
            dest: './public/'
        },
        fonts: {
            src: './source/fonts/*',
            dest: './public/fonts/'
        }
    },
    googleFontsOptions: {
        fontsDir: 'fonts/',
        cssDir: '.',
        cssFilename: 'fonts.css',
        fontDisplayType: 'swap',
        format: 'woff2'
    },
};

/**
 * Компилируем шаблон
 * @returns {*}
 */
let compileTemplate = function () {
    return fileinclude({
        basepath: './source/html',
        prefix: '<%=',
        suffix: '%>',
        indent: true
    })
};

/**
 * Универсальная задача сборки HTML в зависимости от окружения
 */
gulp.task('html', function () {
    return gulp
        .src(configuration.paths.html.src)
        // компилируем шаблон
        .pipe(compileTemplate())
        // Задача: Обрабатывает HTML для PROD-окружения
        .pipe(gulpif(
            configuration.is_production,
            htmlmin({
                removeComments: true,
                collapseWhitespace: true,
                minifyCSS: true,
                minifyJS: true
            })
        ))
        .on('error', function (err) { gutil.log(gutil.colors.red('[Error]'), err.toString()); })
        .pipe(gulp.dest(configuration.paths.html.dest))
});

/**
 * Задача: копирует изображения
 */
gulp.task('images', function () {
    return gulp
        .src(configuration.paths.images.src, { encoding: false })
        .pipe(gulp.dest(configuration.paths.images.dest))
        ;
});

gulp.task('js', function () {
    return gulp.src(configuration.paths.js.src)
        .pipe(concat('scripts.js'))
        .pipe(gulpif(
            configuration.is_production,
            uglify(),
            rename(function (path) {
                // path.basename = path.basename + '.min';
            } )
        ))
        .pipe(gulp.dest(configuration.paths.js.dest))
});

gulp.task('jquery', function () {
    return gulp.src(configuration.paths.jquery.src)
        .pipe(gulp.dest(configuration.paths.jquery.dest))
        ;
});

/**
 * Задача: копирует шрифты
 */
gulp.task('fonts', function () {
    return gulp.src(configuration.paths.fonts.src, { encoding: false })
        .pipe(gulp.dest(configuration.paths.fonts.dest))
        ;
});

/**
 * Задача: компилирует SASS
 */
gulp.task('scss', function (){
    return gulp.src(configuration.paths.css.src)
        .pipe(sass({
            outputStyle: 'expanded',
            silenceDeprecations: ['legacy-js-api']
        }, {}).on('error', sass.logError))
        .pipe(autoprefixer({
            cascade: false
        }))
        .pipe(gulpif(
            configuration.is_production,
            cleanCSS()
        ))
        .pipe(
            concat('styles.css')
        )
        .pipe(
            gulp.dest(configuration.paths.css.dest)
        )
});

/**
 * Задача: скачивает гуглошрифты. Использовали его в экспериментальных целях.
 */
gulp.task("download:font:google", () => {
    return gulp.src('./fonts.list')
        .pipe(googleWebFonts(configuration.googleFontsOptions))
        .pipe(gulp.dest(configuration.paths.fonts.dest))
        ;
});

/**
 * Задача: синхронизации для watch
 */
gulp.task('browser-sync', function (done) {
    browserSync.init({
        server: {
            baseDir: configuration.public
        },
        notify: false,
        middleware: [
            // моки
        ]
    });

    // Действия gulp.watch на изменении исходных файлов: вызываем соотв., задачу перекомпилияции
    gulp.watch('source/scss/*.scss').on('change', gulp.series('scss'));
    gulp.watch('source/js/*.js').on('change', gulp.series('js'));
    gulp.watch('source/images/*.{jpg,png,svg}').on('change', gulp.series('images'));
    gulp.watch('source/*.html').on('change', gulp.series('html'));
    gulp.watch('source/html/sections/*.html').on('change', gulp.series('html'));

    // Действия при изменении публичных файлов (результатов перекомпиляции исходников) - reload browserSync
    gulp.watch("public/js/*.js").on('change', browserSync.reload);
    gulp.watch('public/css/*.css').on('change', browserSync.reload);
    gulp.watch('public/images/*.{jpg,png,svg,ico}').on('change', browserSync.reload);
    gulp.watch('public/*.html').on('change', browserSync.reload);

    done();
    return browserSync.reload();
});

// алиасы для комплексных задач
gulp.task('watch', gulp.series('browser-sync'));
gulp.task('build', gulp.series('html',  'images', 'js', 'jquery', 'fonts', 'scss'));


