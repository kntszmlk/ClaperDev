defmodule ClaperWeb.WheelLive.Index do
  use ClaperWeb, :live_view

  on_mount(ClaperWeb.UserLiveAuth)

  @impl true
  def mount(_params, session, socket) do
    with %{"locale" => locale} <- session do
      Gettext.put_locale(ClaperWeb.Gettext, locale)
    end

    {:ok,
     socket
     |> assign(:page_title, "Çark")
     |> assign(:winner, nil)
     |> assign(:history, [])}
  end

  @impl true
  def handle_event("spin_server", %{"entries" => _, "winner" => winner}, socket) do
    history = [winner | socket.assigns.history] |> Enum.take(20)

    {:noreply,
     socket
     |> assign(:winner, winner)
     |> assign(:history, history)}
  end

  @impl true
  def handle_event("clear_history", _params, socket) do
    {:noreply, assign(socket, :history, [])}
  end
end
