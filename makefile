#!/usr/bin/make
PACKAGE_NAME  = example_package
INSTALL_DIR = example_package
PATH_PROJECT = $(DESTDIR)/var/www/$(INSTALL_DIR)

help:
	@perl -e '$(HELP_ACTION)' $(MAKEFILE_LIST)

update:		##@build Update project from GIT
	@echo Updating project from GIT
	git pull --no-rebase

make_env:   ##@work Prepare local environment
	@npm install

compile:		##@work Compile dev version
	@echo Compiling
	@./node_modules/.bin/gulp build

compile_prod:		##@work Compile public version
	@echo Compiling
	@./node_modules/.bin/gulp build --production

watch:	compile	##@watch Gulp-Watch project
	./node_modules/.bin/gulp watch

# ------------------------------------------------
# Add the following 'help' target to your makefile, add help text after each target name starting with '\#\#'
# A category can be added with @category
GREEN  := $(shell tput -Txterm setaf 2)
YELLOW := $(shell tput -Txterm setaf 3)
WHITE  := $(shell tput -Txterm setaf 7)
RESET  := $(shell tput -Txterm sgr0)
HELP_ACTION = \
	%help; while(<>) { push @{$$help{$$2 // 'options'}}, [$$1, $$3] if /^([a-zA-Z\-_]+)\s*:.*\#\#(?:@([a-zA-Z\-]+))?\s(.*)$$/ }; \
	print "usage: make [target]\n\n"; for (sort keys %help) { print "${WHITE}$$_:${RESET}\n"; \
	for (@{$$help{$$_}}) { $$sep = " " x (32 - length $$_->[0]); print "  ${YELLOW}$$_->[0]${RESET}$$sep${GREEN}$$_->[1]${RESET}\n"; }; \
	print "\n"; }

# -eof-
