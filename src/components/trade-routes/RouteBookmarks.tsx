import React, { useState } from 'react'
import { RouteBookmark } from '../../server/db/schema'
import {
  SingleHopRoute,
  MultiHopRoute,
} from '../../server/services/TradeRouteService'
import { Card, Button, Input, TextArea } from '../ui'
import { Modal } from '../ui/Modal'
import {
  BookmarkIcon,
  HeartIcon,
  TrashIcon,
  PencilIcon,
  ChatBubbleLeftIcon,
  ShareIcon,
  PlayIcon,
} from '@heroicons/react/24/outline'
import {
  BookmarkIcon as _BookmarkIconSolid,
  HeartIcon as HeartIconSolid,
} from '@heroicons/react/24/solid'
import { formatDateTime, formatNumber } from '../../utils/formatters'

type Route = SingleHopRoute | MultiHopRoute

interface RouteBookmarksProps {
  bookmarks: (RouteBookmark & { routeData?: Route })[]
  onToggleFavorite: (_bookmarkId: string) => void
  onDeleteBookmark: (_bookmarkId: string) => void
  onAddNote: (
    _bookmarkId: string,
    _note: { title: string; content: string }
  ) => void
  onExecuteBookmark: (_bookmark: RouteBookmark & { routeData?: Route }) => void
  onShareBookmark: (_bookmark: RouteBookmark & { routeData?: Route }) => void
  loading?: boolean
}

interface BookmarkNoteFormProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (_note: { title: string; content: string }) => void
  bookmarkName: string
}

function BookmarkNoteForm({
  isOpen,
  onClose,
  onSubmit,
  bookmarkName,
}: BookmarkNoteFormProps) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (title.trim() && content.trim()) {
      onSubmit({ title: title.trim(), content: content.trim() })
      setTitle('')
      setContent('')
      onClose()
    }
  }

  const handleClose = () => {
    setTitle('')
    setContent('')
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={`Add Note to ${bookmarkName}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Note Title"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="e.g., Updated cargo capacity requirements"
          required
        />

        <TextArea
          label="Note Content"
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder="Add details about this route..."
          rows={4}
          required
        />

        <div className="flex justify-end space-x-3">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit">Add Note</Button>
        </div>
      </form>
    </Modal>
  )
}

function isMultiHopRoute(route: Route): route is MultiHopRoute {
  return 'legs' in route
}

function BookmarkCard({
  bookmark,
  onToggleFavorite,
  onDeleteBookmark,
  onAddNote,
  onExecuteBookmark,
  onShareBookmark,
}: {
  bookmark: RouteBookmark & { routeData?: Route }
  onToggleFavorite: (_id: string) => void
  onDeleteBookmark: (_id: string) => void
  onAddNote: (_id: string, _note: { title: string; content: string }) => void
  onExecuteBookmark: (_bookmark: RouteBookmark & { routeData?: Route }) => void
  onShareBookmark: (_bookmark: RouteBookmark & { routeData?: Route }) => void
}) {
  const [showNoteForm, setShowNoteForm] = useState(false)

  const route = bookmark.routeData

  return (
    <>
      <Card className="p-4 hover:shadow-md transition-shadow">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <h3 className="font-semibold text-gray-900 dark:text-white">
                  {bookmark.name}
                </h3>
                {bookmark.isFavorite && (
                  <HeartIconSolid className="h-4 w-4 text-red-500" />
                )}
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {bookmark.description}
              </p>
            </div>

            <div className="flex items-center space-x-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onToggleFavorite(bookmark.id)}
                className="p-2"
                title={
                  bookmark.isFavorite
                    ? 'Remove from favorites'
                    : 'Add to favorites'
                }
              >
                {bookmark.isFavorite ? (
                  <HeartIconSolid className="h-4 w-4 text-red-500" />
                ) : (
                  <HeartIcon className="h-4 w-4" />
                )}
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowNoteForm(true)}
                className="p-2"
                title="Add note"
              >
                <ChatBubbleLeftIcon className="h-4 w-4" />
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => onShareBookmark(bookmark)}
                className="p-2"
                title="Share bookmark"
              >
                <ShareIcon className="h-4 w-4" />
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDeleteBookmark(bookmark.id)}
                className="p-2 text-red-500 hover:text-red-700"
                title="Delete bookmark"
              >
                <TrashIcon className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Route Summary */}
          {route && (
            <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  {isMultiHopRoute(route)
                    ? `${route.legs.length}-Hop Route`
                    : 'Single Hop Route'}
                </span>
                <span className="text-sm text-green-600 font-semibold">
                  +
                  {formatNumber(
                    'totalProfit' in route
                      ? route.totalProfit
                      : route.totalProfit
                  )}{' '}
                  units
                </span>
              </div>

              <div className="text-sm text-gray-600 dark:text-gray-300">
                {isMultiHopRoute(route) ? (
                  <>
                    {route.legs[0].buySystem.name} → ... →{' '}
                    {route.legs[route.legs.length - 1].sellSystem.name}
                    <span className="ml-2">({route.legs.length} systems)</span>
                  </>
                ) : (
                  <>
                    {route.buySystem.name} → {route.sellSystem.name}
                    <span className="ml-2">({route.item.name})</span>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Usage Stats */}
          <div className="flex items-center justify-between text-sm text-gray-500">
            <div>
              Used {bookmark.usageCount} time
              {bookmark.usageCount !== 1 ? 's' : ''}
              {bookmark.lastUsed && (
                <span className="ml-2">
                  • Last used {formatDateTime(bookmark.lastUsed)}
                </span>
              )}
            </div>
            <div>Created {formatDateTime(bookmark.createdAt)}</div>
          </div>

          {/* Notes Count */}
          {bookmark.notesCount && bookmark.notesCount > 0 && (
            <div className="flex items-center text-sm text-gray-500">
              <ChatBubbleLeftIcon className="h-3 w-3 mr-1" />
              {bookmark.notesCount} note{bookmark.notesCount !== 1 ? 's' : ''}
            </div>
          )}

          {/* Actions */}
          <div className="flex space-x-2 pt-2 border-t border-gray-200 dark:border-gray-600">
            <Button
              size="sm"
              onClick={() => onExecuteBookmark(bookmark)}
              className="flex items-center space-x-2"
            >
              <PlayIcon className="h-4 w-4" />
              <span>Execute Route</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowNoteForm(true)}
              className="flex items-center space-x-2"
            >
              <PencilIcon className="h-4 w-4" />
              <span>Add Note</span>
            </Button>
          </div>
        </div>
      </Card>

      <BookmarkNoteForm
        isOpen={showNoteForm}
        onClose={() => setShowNoteForm(false)}
        onSubmit={note => onAddNote(bookmark.id, note)}
        bookmarkName={bookmark.name}
      />
    </>
  )
}

export function RouteBookmarks({
  bookmarks,
  onToggleFavorite,
  onDeleteBookmark,
  onAddNote,
  onExecuteBookmark,
  onShareBookmark,
  loading = false,
}: RouteBookmarksProps) {
  const [filter, setFilter] = useState<'all' | 'favorites'>('all')
  const [sortBy, setSortBy] = useState<'recent' | 'usage' | 'name'>('recent')

  const filteredBookmarks = bookmarks.filter(bookmark => {
    if (filter === 'favorites') {
      return bookmark.isFavorite
    }
    return true
  })

  const sortedBookmarks = [...filteredBookmarks].sort((a, b) => {
    switch (sortBy) {
      case 'usage':
        return b.usageCount - a.usageCount
      case 'name':
        return a.name.localeCompare(b.name)
      case 'recent':
      default:
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    }
  })

  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i} className="p-4 animate-pulse">
            <div className="space-y-3">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
            </div>
          </Card>
        ))}
      </div>
    )
  }

  if (bookmarks.length === 0) {
    return (
      <Card className="p-8 text-center">
        <BookmarkIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
          No bookmarks yet
        </h3>
        <p className="text-gray-600 dark:text-gray-400">
          Start bookmarking your favorite trade routes to access them quickly
          later.
        </p>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {/* Filters and Sort */}
      <div className="flex items-center justify-between">
        <div className="flex space-x-2">
          <Button
            variant={filter === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter('all')}
          >
            All ({bookmarks.length})
          </Button>
          <Button
            variant={filter === 'favorites' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter('favorites')}
          >
            Favorites ({bookmarks.filter(b => b.isFavorite).length})
          </Button>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-500">Sort by:</span>
          <select
            value={sortBy}
            onChange={e =>
              setSortBy(e.target.value as 'recent' | 'usage' | 'name')
            }
            className="text-sm border border-gray-300 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-800"
          >
            <option value="recent">Most Recent</option>
            <option value="usage">Most Used</option>
            <option value="name">Name</option>
          </select>
        </div>
      </div>

      {/* Bookmarks List */}
      <div className="space-y-3">
        {sortedBookmarks.map(bookmark => (
          <BookmarkCard
            key={bookmark.id}
            bookmark={bookmark}
            onToggleFavorite={onToggleFavorite}
            onDeleteBookmark={onDeleteBookmark}
            onAddNote={onAddNote}
            onExecuteBookmark={onExecuteBookmark}
            onShareBookmark={onShareBookmark}
          />
        ))}
      </div>

      {filteredBookmarks.length === 0 && filter === 'favorites' && (
        <Card className="p-8 text-center">
          <HeartIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            No favorite bookmarks
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            Mark some bookmarks as favorites to see them here.
          </p>
        </Card>
      )}
    </div>
  )
}
