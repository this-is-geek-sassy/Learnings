#!/usr/bin/bash

AUTHOR="Saswata Mishra   (sasmishra@gmail.com)"
ERROR_PATTERNS=("ERROR" "EXCEPTION" "CRITICAL" "FATAL")
APPPLICATION_LOG="appl.log"

echo -e "\nanalyzing log files \nAuthor: $AUTHOR\n"
echo -e "==================\n"

echo -e "\nList of log files updated in last 24 hours"
LOG_FILES=$(find . -name "*.log" -mtime -1)
echo "LOG_FILES: $LOG_FILES"

for LOG_FILE in $LOG_FILES; do

    echo -e "\n================================================"
    echo -e "\nanalyzing $LOG_FILE"
    echo -e "================================================\n"

    echo -e "\nsearching error messages in $LOG_FILE"
    grep -i "${ERROR_PATTERNS[0]}" $LOG_FILE
    echo "number of error messages: $(grep -c "${ERROR_PATTERNS[0]}" $LOG_FILE)"

    echo -e "\nsearching exception messages in $LOG_FILE"
    grep -i "${ERROR_PATTERNS[1]}" $LOG_FILE
    echo "number of exception messages: $(grep -c "${ERROR_PATTERNS[1]}" $LOG_FILE)"

    echo -e "\nsearching critical messages in $LOG_FILE"
    grep -i "${ERROR_PATTERNS[2]}" $LOG_FILE
    echo "number of critical messages: $(grep -c "${ERROR_PATTERNS[2]}" $LOG_FILE)"

    echo -e "\nsearching fatal messages in appl.log"
    grep -i "${ERROR_PATTERNS[3]}" $LOG_FILE
    echo "number of fatal messages: $(grep -c "${ERROR_PATTERNS[3]}" $LOG_FILE)"
done

###########################################################
###########################################################
echo -e "\nsearching kernel messages in sys.log"
grep -i "kernel" sys.log
echo "number of kernel messages: $(grep -c -i "kernel" sys.log)"
