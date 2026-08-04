#!/bin/bash
##############################################################################
# Pre-commit Git Hook for Frontend
#
# This hook runs automatically before each commit to ensure code quality.
# It runs frontend tests to prevent broken commits.
#
##############################################################################

# Run the pre-commit tests script
./scripts/pre-commit-tests.sh

# Exit with the same code as the test script
exit $?