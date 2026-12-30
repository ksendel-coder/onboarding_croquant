package domains

import (
	"errors"
	"fmt"

	"github.com/ksendel-coder/onboarding_croquant/platform/errs"
)

// Business Logic Error

type LogicError struct {
	Err   error
	Stage string
	Code  int
}

func (le *LogicError) Error() string {
	return fmt.Sprintf("failure during %s: %v", le.Stage, le.Err)
}

func (le *LogicError) Message() string {
	if le.Err == nil {
		return fmt.Sprintf("An error occurred during %s", le.Stage)
	}
	return errs.Capitalise(le.Err.Error())
}

func (le *LogicError) ToHTTPError() *errs.HTTPError {
	return &errs.HTTPError{
		Message: le.Message(),
		Error:   fmt.Sprintf("failure during %s: %s", le.Stage, le.Err),
	}
}

func (le *LogicError) Unwrap() error {
	return le.Err
}

func (le *LogicError) StatusCode() int {
	return le.Code
}

// Onboarding Reasons

var (
	ErrTitleRequired      = errors.New("title is required")
	ErrOriginRequired     = errors.New("allowed_origins must not be empty")
	ErrInvalidOrigin      = errors.New("invalid origin format")
	ErrAppNotFound        = errors.New("app not found")
	ErrAppKeyRequired     = errors.New("X-App-Key header is required")
	ErrOriginNotAllowed   = errors.New("origin is not in the allowed list")
	ErrSubjectRequired    = errors.New("subjectId is required")
	ErrTargetPathRequired = errors.New("target_path is required")
	ErrPriorityNegative   = errors.New("priority must be >= 0")
	ErrTourNotFound       = errors.New("tour not found")
	ErrVersionNotFound    = errors.New("version not found")
	ErrHintNotFound       = errors.New("hint not found")
	ErrBadPlacement       = errors.New("invalid placement value")
	ErrBadHintPagePath    = errors.New("hint page path must be an absolute path on the same site")
	ErrSelectorRequired   = errors.New("selector is required")
	ErrReorderMismatch    = errors.New("reorder ids do not match existing tour hints")
	ErrVersionImmutable   = errors.New("published and archived versions cannot be edited")
	ErrNoDraft            = errors.New("tour has no draft to work with")
	ErrUserNotFound       = errors.New("user not found")
	ErrEmailRequired      = errors.New("email is required")
	ErrInvalidEmail       = errors.New("invalid email")
	ErrPasswordTooShort   = errors.New("password must contain at least 8 characters")
	ErrInvalidCredentials = errors.New("invalid email or password")
	ErrSessionNotFound    = errors.New("session not found")
	ErrUnauthorized       = errors.New("authentication required")
	ErrAccessDenied       = errors.New("access denied")
	ErrInvalidProfileName = errors.New("first name and last name are required")
)

// Helpers

func logicErr(err error, stage string, code int) error {
	return &LogicError{Err: err, Stage: stage, Code: code}
}

var ErrInvalidNewPassword = errors.New("new password must differ from current password and fit within 72 bytes")
