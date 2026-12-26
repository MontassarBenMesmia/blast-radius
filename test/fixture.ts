import { sourceFile } from "../src/corpus.ts";

export const files = [
  sourceFile("src/zcl_job.clas.abap", `CLASS zcl_job DEFINITION PUBLIC.
  PUBLIC SECTION.
    INTERFACES zif_task.
ENDCLASS.
CLASS zcl_job IMPLEMENTATION.
ENDCLASS.`),
  sourceFile("src/zcl_runner.clas.abap", `CLASS zcl_runner DEFINITION PUBLIC.
  PUBLIC SECTION.
    METHODS run IMPORTING iv_type TYPE string.
ENDCLASS.
CLASS zcl_runner IMPLEMENTATION.
  METHOD run.
    DATA lv_name TYPE string.
    DATA lo_task TYPE REF TO object.
    CONCATENATE 'ZCL_' iv_type INTO lv_name.
    CREATE OBJECT lo_task TYPE (lv_name).
    CALL METHOD lo_task->('START').
    ASSIGN (lv_name) TO FIELD-SYMBOL(<lv_any>).
  ENDMETHOD.
ENDCLASS.`),
  sourceFile("src/zcl_direct.clas.abap", `CLASS zcl_direct DEFINITION PUBLIC INHERITING FROM zcl_job ABSTRACT.
ENDCLASS.
CLASS zcl_direct IMPLEMENTATION.
ENDCLASS.`),
  sourceFile("src/zcl_quoted.clas.abap", `CLASS zcl_quoted DEFINITION PUBLIC.
  PUBLIC SECTION.
    METHODS run.
ENDCLASS.
CLASS zcl_quoted IMPLEMENTATION.
  METHOD run.
    CALL METHOD ('ZCL_JOB')=>('START').
    CALL FUNCTION 'Z_FIXED'.
  ENDMETHOD.
ENDCLASS.`),
  sourceFile("src/zcl_comment.clas.abap", `CLASS zcl_comment DEFINITION PUBLIC.
  PUBLIC SECTION.
    METHODS run.
ENDCLASS.
CLASS zcl_comment IMPLEMENTATION.
  METHOD run.
* zcl_job used to be here
    WRITE 'ZCL_JOB'.
    WRITE 'ZCL_JOB_LOG'.
  ENDMETHOD.
ENDCLASS.`),
];
