package repositories

import (
	"context"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/ksendel-coder/onboarding_croquant/onboarding/internal/domains"
	"github.com/ksendel-coder/onboarding_croquant/platform/errs"
	"github.com/rs/zerolog"
)

type AuthRepository struct {
	pool   *pgxpool.Pool
	logger *zerolog.Logger
}

func NewAuthRepository(
	pool *pgxpool.Pool,
	logger *zerolog.Logger,
) *AuthRepository {
	return &AuthRepository{
		pool:   pool,
		logger: logger,
	}
}

func (ar *AuthRepository) CreateUser(
	ctx context.Context,
	user *domains.User,
) error {
	err := ar.pool.QueryRow(ctx, `
		INSERT INTO users (
		    first_name,
        	last_name,
			email,
			password_hash
		)
		VALUES ($1, $2, $3, $4)
		RETURNING id, created_at`,
		user.FirstName,
		user.LastName,
		user.Email,
		user.PasswordHash,
	).Scan(
		&user.Id,
		&user.CreatedAt,
	)

	return wrap(
		err,
		domains.ErrUserNotFound,
		user.Email,
		errs.Create,
	)
}

func (ar *AuthRepository) UserByEmail(
	ctx context.Context,
	email string,
) (*domains.User, error) {
	user := new(domains.User)

	err := ar.pool.QueryRow(ctx, `
		SELECT
			id,
			first_name,
			last_name,
			email,
			password_hash,
			created_at
		FROM users
		WHERE email = $1`,
		email,
	).Scan(
		&user.Id,
		&user.FirstName,
		&user.LastName,
		&user.Email,
		&user.PasswordHash,
		&user.CreatedAt,
	)

	if err != nil {
		return nil, wrap(
			err,
			domains.ErrUserNotFound,
			email,
			errs.Retrieve,
		)
	}

	return user, nil
}

func (ar *AuthRepository) UserById(
	ctx context.Context,
	userId uuid.UUID,
) (*domains.User, error) {
	user := new(domains.User)

	err := ar.pool.QueryRow(ctx, `
		SELECT
			id,
			first_name,
			last_name,
			email,
			password_hash,
			created_at
		FROM users
		WHERE id = $1`,
		userId,
	).Scan(
		&user.Id,
		&user.FirstName,
		&user.LastName,
		&user.Email,
		&user.PasswordHash,
		&user.CreatedAt,
	)

	if err != nil {
		return nil, wrap(
			err,
			domains.ErrUserNotFound,
			userId.String(),
			errs.Retrieve,
		)
	}

	return user, nil
}

func (ar *AuthRepository) CreateSession(
	ctx context.Context,
	session *domains.AdminSession,
) error {
	err := ar.pool.QueryRow(ctx, `
		INSERT INTO admin_sessions (
			user_id,
			token_hash,
			expires_at
		)
		VALUES ($1, $2, $3)
		RETURNING id, created_at`,
		session.UserId,
		session.TokenHash,
		session.ExpiresAt,
	).Scan(
		&session.Id,
		&session.CreatedAt,
	)

	return wrap(
		err,
		domains.ErrSessionNotFound,
		session.UserId.String(),
		errs.Create,
	)
}

func (ar *AuthRepository) SessionByTokenHash(
	ctx context.Context,
	tokenHash string,
) (
	*domains.AdminSession,
	*domains.User,
	error,
) {
	session := new(domains.AdminSession)
	user := new(domains.User)

	err := ar.pool.QueryRow(ctx, `
		SELECT
			s.id,
			s.user_id,
			s.token_hash,
			s.expires_at,
			s.created_at,
			u.id,
			u.first_name,
			u.last_name,
			u.email,
			u.password_hash,
			u.created_at
		FROM admin_sessions s
		JOIN users u
		  ON u.id = s.user_id
		WHERE s.token_hash = $1
		  AND s.expires_at > now()`,
		tokenHash,
	).Scan(
		&session.Id,
		&session.UserId,
		&session.TokenHash,
		&session.ExpiresAt,
		&session.CreatedAt,
		&user.Id,
		&user.FirstName,
		&user.LastName,
		&user.Email,
		&user.PasswordHash,
		&user.CreatedAt,
	)

	if err != nil {
		return nil, nil, wrap(
			err,
			domains.ErrSessionNotFound,
			tokenHash,
			errs.Retrieve,
		)
	}

	return session, user, nil
}

func (ar *AuthRepository) DeleteSessionByTokenHash(
	ctx context.Context,
	tokenHash string,
) error {
	tag, err := ar.pool.Exec(ctx, `
		DELETE FROM admin_sessions
		WHERE token_hash = $1`,
		tokenHash,
	)
	if err != nil {
		return wrap(
			err,
			domains.ErrSessionNotFound,
			tokenHash,
			errs.Delete,
		)
	}

	if tag.RowsAffected() == 0 {
		return errs.NotFound(
			domains.ErrSessionNotFound,
			tokenHash,
		)
	}

	return nil
}

func (ar *AuthRepository) UserHasApp(
	ctx context.Context,
	userId uuid.UUID,
	appId uuid.UUID,
) (bool, error) {
	var allowed bool

	err := ar.pool.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1
			FROM user_apps
			WHERE user_id = $1
			  AND app_id = $2
		)`,
		userId,
		appId,
	).Scan(&allowed)

	if err != nil {
		return false, wrap(
			err,
			domains.ErrAppNotFound,
			appId.String(),
			errs.Retrieve,
		)
	}

	return allowed, nil
}

func (ar *AuthRepository) UserHasTour(
	ctx context.Context,
	userId uuid.UUID,
	tourId uuid.UUID,
) (bool, error) {
	var allowed bool

	err := ar.pool.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1
			FROM tours t
			JOIN user_apps ua
			  ON ua.app_id = t.app_id
			WHERE ua.user_id = $1
			  AND t.id = $2
			  AND t.archived_at IS NULL
		)`,
		userId,
		tourId,
	).Scan(&allowed)

	if err != nil {
		return false, wrap(
			err,
			domains.ErrTourNotFound,
			tourId.String(),
			errs.Retrieve,
		)
	}

	return allowed, nil
}

func (ar *AuthRepository) UpdateNames(
	ctx context.Context,
	userId uuid.UUID,
	firstName string,
	lastName string,
) (*domains.User, error) {
	user := new(domains.User)
	err := ar.pool.QueryRow(ctx, `
        UPDATE users
        SET first_name = $2, last_name = $3
        WHERE id = $1
        RETURNING id, first_name, last_name, email, password_hash, created_at`,
		userId, firstName, lastName,
	).Scan(
		&user.Id,
		&user.FirstName,
		&user.LastName,
		&user.Email,
		&user.PasswordHash,
		&user.CreatedAt,
	)
	if err != nil {
		return nil, wrap(err, domains.ErrUserNotFound, userId.String(), errs.Update)
	}
	return user, nil
}

func (ar *AuthRepository) UpdatePasswordHash(ctx context.Context, userId uuid.UUID, previousHash, newHash string) (bool, error) {
	tag, err := ar.pool.Exec(ctx, `
		UPDATE users SET password_hash = $3
		WHERE id = $1 AND password_hash = $2`,
		userId, previousHash, newHash,
	)
	if err != nil {
		return false, wrap(err, domains.ErrUserNotFound, userId.String(), errs.Update)
	}
	return tag.RowsAffected() == 1, nil
}

func (ar *AuthRepository) DeleteUser(ctx context.Context, userId uuid.UUID, passwordHash string) (bool, error) {
	tag, err := ar.pool.Exec(ctx, `DELETE FROM users WHERE id = $1 AND password_hash = $2`, userId, passwordHash)
	if err != nil {
		return false, wrap(err, domains.ErrUserNotFound, userId.String(), errs.Delete)
	}
	return tag.RowsAffected() == 1, nil
}
