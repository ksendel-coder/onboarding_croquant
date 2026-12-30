package server

import (
	"io/fs"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/gin-gonic/gin"
)

func registerFrontend(router *gin.Engine, directory string) {
	files := os.DirFS(directory)
	widget := filepath.Join(directory, "onboarding-widget.js")
	router.GET("/onboarding-widget.js", func(c *gin.Context) {
		c.Header("Access-Control-Allow-Origin", "*")
		c.File(widget)
	})
	router.HEAD("/onboarding-widget.js", func(c *gin.Context) {
		c.Header("Access-Control-Allow-Origin", "*")
		c.File(widget)
	})
	router.Static("/assets", filepath.Join(directory, "assets"))
	router.NoRoute(func(c *gin.Context) {
		path := c.Request.URL.Path
		if (c.Request.Method != http.MethodGet && c.Request.Method != http.MethodHead) ||
			path == "/v1" || strings.HasPrefix(path, "/v1/") {
			return
		}

		if name := strings.TrimPrefix(path, "/"); name != "" {
			entry, err := fs.Stat(files, name)
			if err == nil && entry.Mode().IsRegular() {
				http.ServeFileFS(c.Writer, c.Request, files, name)
				return
			}
			if filepath.Ext(name) != "" {
				return
			}
		}
		c.File(filepath.Join(directory, "index.html"))
	})
}
